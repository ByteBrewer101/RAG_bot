"""
Document management API routes
"""
import logging
import uuid
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, UploadFile, File, Form, BackgroundTasks, Query
import json

from app.database.session import SessionLocal
from app.schemas.document import (
    DocumentResponse, DocumentUpload, DocumentList,
    DocumentProcessRequest, DocumentProcessResponse,
    DocumentChunkResponse, DocumentSearchRequest, DocumentSearchResponse
)
from app.dependencies import (
    CurrentUserDep, CurrentTenantDep, DatabaseDep,
    DocumentServiceDep, VectorServiceDep, TenantServiceDep, ProjectServiceDep, EmbeddingServiceDep
)
from app.models.document import Document, DocumentChunk
from app.services.document_service import DocumentService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["Documents"])


async def _process_document_background(document_id: str, tenant_id: str) -> None:
    """Process a document in a background task with its own DB session."""
    db = SessionLocal()
    try:
        service = DocumentService()
        await service.process_document(db=db, document_id=document_id, tenant_id=tenant_id)
    except Exception as e:
        logger.error(f"Background document processing failed for {document_id}: {e}")
    finally:
        db.close()


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    document_service: DocumentServiceDep,
    file: UploadFile = File(...),
    project_id: str = Form(...),
    metadata: Optional[str] = Form(None)
):
    """
    Upload a document for the current tenant.
    project_id is mandatory - the document must belong to a project.
    metadata is optional.
    """
    try:
        # Validate project_id is a UUID
        try:
            uuid.UUID(project_id)
        except (ValueError, AttributeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid project ID format"
            )

        # Validate project exists and belongs to the current tenant
        project = document_service.get_project(
            db=db,
            project_id=project_id,
            tenant_id=str(current_tenant.id)
        )
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found or does not belong to your tenant"
            )

        # Parse metadata if provided (optional)
        parsed_metadata = {}
        if metadata:
            try:
                parsed_metadata = json.loads(metadata)
            except json.JSONDecodeError:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid metadata JSON format"
                )

        # Upload document linked to the project
        document = await document_service.upload_document(
            db=db,
            tenant_id=str(current_tenant.id),
            project_id=project_id,
            file=file,
            metadata=parsed_metadata
        )

        # Start background processing with a task-owned DB session
        background_tasks.add_task(
            _process_document_background,
            document_id=str(document.id),
            tenant_id=str(current_tenant.id),
        )

        logger.info(f"Document uploaded: {document.id} by {current_user.email} in project {project_id}")
        return document

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Document upload failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document upload failed"
        )


@router.get("/", response_model=DocumentList)
async def list_documents(
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    document_service: DocumentServiceDep,
    skip: int = 0,
    limit: int = 20,
    status_filter: Optional[str] = None,
    project_id: Optional[str] = Query(None, description="Filter documents by project ID"),
):
    """
    List documents for the current tenant, optionally filtered by project.
    """
    try:
        if project_id:
            try:
                uuid.UUID(project_id)
            except (ValueError, AttributeError):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid project ID format",
                )

        documents = document_service.list_documents(
            db=db,
            tenant_id=str(current_tenant.id),
            skip=skip,
            limit=limit,
            status_filter=status_filter,
            project_id=project_id,
        )

        # Get total count for pagination
        total_query = db.query(Document).filter(Document.tenant_id == current_tenant.id)
        if project_id:
            total_query = total_query.filter(Document.project_id == project_id)
        if status_filter:
            total_query = total_query.filter(Document.status == status_filter)
        total = total_query.count()

        size = limit if limit > 0 else 20
        return DocumentList(
            documents=documents,
            total=total,
            page=skip // size + 1,
            size=size,
            pages=(total + size - 1) // size,
        )
        
    except Exception as e:
        logger.error(f"Failed to list documents: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list documents"
        )


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    document_service: DocumentServiceDep
):
    """
    Get document by ID (tenant-scoped)
    """
    try:
        document = document_service.get_document(
            db=db,
            document_id=document_id,
            tenant_id=str(current_tenant.id)
        )
        
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found"
            )
        
        return document
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get document: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get document"
        )


@router.post("/{document_id}/process", response_model=DocumentProcessResponse)
async def process_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    document_service: DocumentServiceDep,
    force_reprocess: bool = False
):
    """
    Process or reprocess a document
    """
    try:
        # Validate document exists and belongs to tenant
        document = document_service.get_document(
            db=db,
            document_id=document_id,
            tenant_id=str(current_tenant.id)
        )
        
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found"
            )
        
        # Check if already processed
        if document.status == "processed" and not force_reprocess:
            return DocumentProcessResponse(
                document_id=document.id,
                status="already_processed",
                message="Document already processed. Use force_reprocess=true to reprocess."
            )
        
        # Start background processing with a task-owned DB session
        background_tasks.add_task(
            _process_document_background,
            document_id=document_id,
            tenant_id=str(current_tenant.id),
        )
        
        return DocumentProcessResponse(
            document_id=document.id,
            status="processing",
            message="Document processing started"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to process document: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process document"
        )


@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    document_service: DocumentServiceDep
):
    """
    Delete document and all associated data
    """
    try:
        success = await document_service.delete_document(
            db=db,
            document_id=document_id,
            tenant_id=str(current_tenant.id)
        )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found"
            )
        
        logger.info(f"Document deleted: {document_id} by {current_user.email}")
        return {"message": "Document deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete document: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete document"
        )


@router.get("/{document_id}/chunks", response_model=List[DocumentChunkResponse])
async def get_document_chunks(
    document_id: str,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    document_service: DocumentServiceDep,
    skip: int = 0,
    limit: int = 50
):
    """
    Get chunks for a specific document
    """
    try:
        # Validate document exists and belongs to tenant
        document = document_service.get_document(
            db=db,
            document_id=document_id,
            tenant_id=str(current_tenant.id)
        )
        
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found"
            )
        
        # Get chunks
        chunks = db.query(DocumentChunk).filter(
            DocumentChunk.document_id == document_id
        ).offset(skip).limit(limit).all()
        
        return chunks
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get document chunks: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get document chunks"
        )


@router.post("/search", response_model=DocumentSearchResponse)
async def search_documents(
    search_request: DocumentSearchRequest,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    vector_service: VectorServiceDep,
    project_service: ProjectServiceDep,
    embedding_service: EmbeddingServiceDep,
):
    """
    Search documents using vector similarity (project-scoped)
    """
    try:
        project = project_service.get_project_or_404(
            db=db,
            project_id=str(search_request.project_id),
            tenant_id=str(current_tenant.id),
        )
        if not project.is_active:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Project is not active")

        collection_name = vector_service.get_project_collection_name(str(project.id))
        embedding_dimension = embedding_service.get_embedding_dimension(model_name=project.embedding_model)
        await vector_service.init_collection(collection_name=collection_name, embedding_dimension=embedding_dimension)

        # Generate query embedding using project embedding model
        query_embedding = await embedding_service.embed_text(
            search_request.query,
            model_name=project.embedding_model,
        )
        
        filter_conditions = {"project_id": str(project.id)}
        
        search_results = await vector_service.search_documents(
            tenant_id=str(current_tenant.id),
            query_embedding=query_embedding,
            limit=search_request.limit,
            score_threshold=search_request.score_threshold,
            filter_conditions=filter_conditions,
            collection_name=collection_name,
        )

        if search_request.document_ids:
            allowed = {str(doc_id) for doc_id in search_request.document_ids}
            search_results = [r for r in search_results if str(r.get("document_id")) in allowed]
        
        # Format results
        formatted_results = [
            {
                "chunk_id": result["id"],
                "document_id": result["document_id"],
                "score": result["score"],
                "text": result["text"],
                "source": result["source"],
                "page_number": result.get("page_number"),
                "chunk_index": result["chunk_index"],
                "doc_metadata": result["metadata"]
            }
            for result in search_results
        ]
        
        return DocumentSearchResponse(
            query=search_request.query,
            results=formatted_results,
            total_found=len(search_results),
            search_time_ms=0.0  # Would be calculated in real implementation
        )
        
    except Exception as e:
        logger.error(f"Document search failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document search failed"
        )