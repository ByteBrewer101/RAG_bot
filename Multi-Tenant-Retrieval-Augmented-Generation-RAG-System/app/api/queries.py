"""
Query and RAG API routes
"""
import logging
import time
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, BackgroundTasks, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from uuid import uuid4

from app.schemas.query import (
    QueryRequest, QueryResponse, QueryHistory, QueryFeedback,
    RAGRequest, RAGResponse, ContextDocument, QueryAnalytics
)
from app.dependencies import (
    CurrentUserDep, CurrentTenantDep, DatabaseDep,
    VectorServiceDep, LLMServiceDep, EmbeddingServiceDep, ProjectServiceDep,
    ChatAuthContextDep,
)
from app.api.sdk import _enforce_tenant_daily_quota, enforce_sdk_rate_limit
from app.config import settings
from app.models.query import Query, QueryResponse as QueryResponseModel
import app.services.usage_service as usage_service

logger = logging.getLogger(__name__)

OUT_OF_CONTEXT_MESSAGE = "this conversation is out of context for me"

router = APIRouter(prefix="/queries", tags=["Queries & RAG"])


@router.get("/debug/vector-status")
async def debug_vector_status(
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    vector_service: VectorServiceDep,
    project_service: ProjectServiceDep,
    db: DatabaseDep,
    project_id: str,
):
    """
    Debug endpoint to check vector store status for a project
    """
    try:
        project = project_service.get_project_or_404(db=db, project_id=project_id, tenant_id=str(current_tenant.id))
        collection_name = vector_service.get_project_collection_name(str(project.id))
        collection_exists = await vector_service.init_collection(collection_name=collection_name)
        
        # Get collection info
        collection_info = await vector_service.async_client.get_collection(collection_name)
        
        # Count documents for this tenant
        from qdrant_client.http.models import Filter, FieldCondition, MatchValue
        search_filter = Filter(
            must=[
                FieldCondition(
                    key="tenant_id",
                    match=MatchValue(value=str(current_tenant.id))
                )
            ]
        )
        
        # Get document count
        scroll_result = await vector_service.async_client.scroll(
            collection_name=collection_name,
            scroll_filter=search_filter,
            limit=1000,
            with_payload=True,
            with_vectors=False
        )
        
        documents = scroll_result[0] if scroll_result else []
        
        return {
            "collection_exists": collection_exists,
            "total_vectors": collection_info.vectors_count,
            "tenant_documents": len(documents),
            "tenant_id": str(current_tenant.id),
            "sample_documents": [
                {
                    "id": doc.id,
                    "document_id": doc.payload.get("document_id"),
                    "source": doc.payload.get("source", "")[:50] + "..." if doc.payload.get("source") else None
                }
                for doc in documents[:5]  # Show first 5 documents
            ]
        }
        
    except Exception as e:
        logger.error(f"Debug vector status failed: {e}")
        return {
            "error": str(e),
            "collection_exists": False,
            "tenant_documents": 0
        }


@router.get("/debug/search-test")
async def debug_search_test(
    project_id: str,
    query: str = "test",
    max_chunks: int = 5,
    score_threshold: float = 0.3,
    current_user: CurrentUserDep = None,
    current_tenant: CurrentTenantDep = None,
    db: DatabaseDep = None,
    vector_service: VectorServiceDep = None,
    embedding_service: EmbeddingServiceDep = None,
    project_service: ProjectServiceDep = None,
):
    """
    Debug endpoint to test search functionality
    """
    try:
        project = project_service.get_project_or_404(db=db, project_id=project_id, tenant_id=str(current_tenant.id))
        collection_name = vector_service.get_project_collection_name(str(project.id))
        await vector_service.init_collection(
            collection_name=collection_name,
            embedding_dimension=embedding_service.get_embedding_dimension(model_name=project.embedding_model),
        )

        # Generate embedding for the query
        query_embedding = await embedding_service.embed_text(query, model_name=project.embedding_model)
        
        # Perform search
        search_results = await vector_service.search_documents(
            tenant_id=str(current_tenant.id),
            query_embedding=query_embedding,
            limit=max_chunks,
            score_threshold=score_threshold,
            filter_conditions={"project_id": str(project.id)},
            collection_name=collection_name,
        )
        
        return {
            "query": query,
            "tenant_id": str(current_tenant.id),
            "embedding_dimension": len(query_embedding),
            "score_threshold": score_threshold,
            "results_found": len(search_results),
            "results": search_results[:3] if search_results else [],  # Show first 3 results
            "all_scores": [r.get("score", 0) for r in search_results] if search_results else []
        }
        
    except Exception as e:
        logger.error(f"Debug search test failed: {e}")
        return {
            "error": str(e),
            "query": query,
            "results_found": 0
        }


@router.post("/rag/stream")
async def generate_rag_response_stream(
    rag_request: RAGRequest,
    raw_request: Request,
    db: DatabaseDep,
    vector_service: VectorServiceDep,
    llm_service: LLMServiceDep,
    embedding_service: EmbeddingServiceDep,
    project_service: ProjectServiceDep,
    ctx: ChatAuthContextDep,
):
    """
    Generate streaming RAG response
    """
    try:
        if ctx.auth_type == "publishable_key":
            project = ctx.project
            enforce_sdk_rate_limit(raw_request, project)
            _enforce_tenant_daily_quota(db, ctx.tenant)
        else:
            if not rag_request.project_id:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="project_id is required for JWT-authenticated requests",
                )
            project = project_service.get_project_or_404(
                db=db,
                project_id=str(rag_request.project_id),
                tenant_id=str(ctx.tenant.id),
            )
        if not project or not project.is_active:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Project is not active")

        # Project hard quota (shared across JWT/SDK). UNLIMITED mode bypasses enforcement but usage is still tracked.
        usage_service.enforce_project_quota(db, project.id)

        collection_name = vector_service.get_project_collection_name(str(project.id))
        embedding_dimension = embedding_service.get_embedding_dimension(model_name=project.embedding_model)
        await vector_service.init_collection(collection_name=collection_name, embedding_dimension=embedding_dimension)

        # Generate query embedding using project embedding model
        query_embedding = await embedding_service.embed_text(
            rag_request.query,
            model_name=project.embedding_model,
        )
        
        # Retrieve relevant documents
        filter_conditions = {"project_id": str(project.id)}
        search_results = await vector_service.search_documents(
            tenant_id=str(ctx.tenant.id),
            query_embedding=query_embedding,
            limit=rag_request.max_chunks,
            score_threshold=rag_request.score_threshold,
            filter_conditions=filter_conditions,
            collection_name=collection_name,
        )
        if rag_request.document_ids:
            allowed = {str(doc_id) for doc_id in rag_request.document_ids}
            search_results = [r for r in search_results if str(r.get("document_id")) in allowed]
        
        # Short-circuit when retrieval is empty or only vaguely relevant.
        top_score = max((float(r.get("score", 0.0) or 0.0) for r in search_results), default=0.0)
        llm_provider = rag_request.llm_provider or project.llm_provider
        llm_model = rag_request.llm_model or project.llm_model
        if not search_results or top_score < settings.rag_min_relevance_score:
            logger.info(
                "Streaming RAG query out of context for user %s (%s): top_score=%s floor=%s",
                ctx.user.email, ctx.auth_type, top_score, settings.rag_min_relevance_score,
            )

            # Count as a successfully answered query (completed response).
            try:
                ooc_query = Query(
                    tenant_id=ctx.tenant.id,
                    user_id=ctx.user.id,
                    project_id=project.id,
                    query_text=rag_request.query,
                    query_type="rag",
                    processing_time_ms=0.0,
                    status="completed",
                    retrieved_chunks_count=0,
                    retrieved_documents=[],
                    similarity_threshold=rag_request.score_threshold,
                    llm_provider=llm_provider,
                    llm_model=llm_model,
                    input_tokens=0,
                    output_tokens=0,
                    total_tokens=0,
                    estimated_cost=0.0,
                    session_id=rag_request.session_id,
                    conversation_turn=rag_request.conversation_turn,
                    query_metadata={
                        "source": "console_stream" if ctx.auth_type == "jwt" else "publishable_key_stream",
                        "project_id": str(project.id),
                        "out_of_context": True,
                        "top_retrieval_score": top_score,
                        "relevance_floor": settings.rag_min_relevance_score,
                    },
                )
                db.add(ooc_query)
                db.commit()
                db.refresh(ooc_query)
                db.add(
                    QueryResponseModel(
                        query_id=ooc_query.id,
                        response_text=OUT_OF_CONTEXT_MESSAGE,
                        response_format="text",
                        context_used="",
                        context_chunks=[],
                        confidence_score=0.0,
                        source_attribution=[],
                        contains_citations=False,
                        fact_checked=False,
                    )
                )
                db.commit()
            except Exception:
                db.rollback()
                logger.error("Failed to persist out-of-context stream query usage", exc_info=True)

            async def out_of_context_stream():
                yield f"data: {OUT_OF_CONTEXT_MESSAGE}\n\n"
                yield "data: [DONE]\n\n"

            return StreamingResponse(
                out_of_context_stream(),
                media_type="text/plain",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "Content-Type": "text/plain; charset=utf-8"
                }
            )

        # Format context documents
        context_documents = [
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

        # Generate streaming response
        response_stream = await llm_service.generate_rag_response(
            query=rag_request.query,
            context_documents=context_documents,
            provider=llm_provider,
            model=llm_model,
            system_prompt=rag_request.system_prompt,
            temperature=rag_request.temperature,
            max_tokens=rag_request.max_tokens,
            stream=True
        )
        
        started_at = time.time()

        async def stream_generator():
            full_response_parts: list[str] = []
            completed = False
            try:
                async for chunk in response_stream:
                    full_response_parts.append(chunk)
                    yield f"data: {chunk}\n\n"
                completed = True
                yield "data: [DONE]\n\n"
            except Exception as e:
                logger.error(f"Streaming error: {e}")
                yield f"data: [ERROR: {str(e)}]\n\n"
            finally:
                if completed:
                    try:
                        processing_time = (time.time() - started_at) * 1000
                        response_text = "".join(full_response_parts)
                        usage_query = Query(
                            tenant_id=ctx.tenant.id,
                            user_id=ctx.user.id,
                            project_id=project.id,
                            query_text=rag_request.query,
                            query_type="rag",
                            processing_time_ms=processing_time,
                            status="completed",
                            retrieved_chunks_count=len(context_documents),
                            retrieved_documents=[str(doc["document_id"]) for doc in context_documents],
                            similarity_threshold=rag_request.score_threshold,
                            llm_provider=llm_provider,
                            llm_model=llm_model,
                            input_tokens=0,
                            output_tokens=0,
                            total_tokens=0,
                            estimated_cost=0.0,
                            session_id=rag_request.session_id,
                            conversation_turn=rag_request.conversation_turn,
                            query_metadata={
                                "source": "console_stream" if ctx.auth_type == "jwt" else "publishable_key_stream",
                                "project_id": str(project.id),
                            },
                        )
                        db.add(usage_query)
                        db.commit()
                        db.refresh(usage_query)
                        db.add(
                            QueryResponseModel(
                                query_id=usage_query.id,
                                response_text=response_text,
                                response_format="text",
                                context_used="\n\n".join(doc.get("text", "") for doc in context_documents),
                                context_chunks=[str(doc.get("chunk_id")) for doc in context_documents],
                                confidence_score=None,
                                source_attribution=list({doc.get("source", "Unknown") for doc in context_documents}),
                                contains_citations=False,
                                fact_checked=False,
                            )
                        )
                        db.commit()
                    except Exception:
                        db.rollback()
                        logger.error("Failed to persist completed stream query usage", exc_info=True)
        
        return StreamingResponse(
            stream_generator(),
            media_type="text/plain",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Content-Type": "text/plain; charset=utf-8"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Streaming RAG query failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Streaming RAG query failed"
        )


@router.get("/history", response_model=QueryHistory)
async def get_query_history(
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    skip: int = 0,
    limit: int = 20,
    session_id: Optional[str] = None
):
    """
    Get query history for current user/tenant
    """
    try:
        query = db.query(Query).filter(
            Query.tenant_id == current_tenant.id,
            Query.user_id == current_user.id
        )
        
        if session_id:
            query = query.filter(Query.session_id == session_id)
        
        query = query.order_by(Query.created_at.desc())
        
        total = query.count()
        queries = query.offset(skip).limit(limit).all()
        
        return QueryHistory(
            queries=queries,
            total=total,
            page=skip // limit + 1,
            size=limit,
            pages=(total + limit - 1) // limit
        )
        
    except Exception as e:
        logger.error(f"Failed to get query history: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get query history"
        )


@router.get("/{query_id}", response_model=QueryResponse)
async def get_query(
    query_id: str,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep
):
    """
    Get specific query by ID
    """
    try:
        query = db.query(Query).filter(
            Query.id == query_id,
            Query.tenant_id == current_tenant.id,
            Query.user_id == current_user.id
        ).first()
        
        if not query:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Query not found"
            )
        
        return query
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get query: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get query"
        )


@router.post("/{query_id}/feedback")
async def submit_query_feedback(
    query_id: str,
    feedback: QueryFeedback,
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep
):
    """
    Submit feedback for a query
    """
    try:
        query = db.query(Query).filter(
            Query.id == query_id,
            Query.tenant_id == current_tenant.id,
            Query.user_id == current_user.id
        ).first()
        
        if not query:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Query not found"
            )
        
        # Update query with feedback
        query.user_rating = feedback.rating
        query.feedback = feedback.feedback
        
        db.commit()
        
        logger.info(f"Feedback submitted for query {query_id} by {current_user.email}")
        return {"message": "Feedback submitted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to submit feedback: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to submit feedback"
        )


@router.get("/analytics/summary", response_model=QueryAnalytics)
async def get_query_analytics(
    current_user: CurrentUserDep,
    current_tenant: CurrentTenantDep,
    db: DatabaseDep,
    days: int = 30
):
    """
    Get query analytics for the tenant
    """
    try:
        from datetime import datetime, timedelta
        from sqlalchemy import func
        
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        
        # Base query for the period
        base_query = db.query(Query).filter(
            Query.tenant_id == current_tenant.id,
            Query.created_at >= start_date,
            Query.created_at <= end_date
        )
        
        # Total queries in period
        total_queries = base_query.count()
        
        # Queries today
        queries_today = db.query(Query).filter(
            Query.tenant_id == current_tenant.id,
            Query.created_at >= today_start
        ).count()
        
        # Average processing time
        avg_processing_time = base_query.filter(
            Query.processing_time_ms.isnot(None)
        ).with_entities(func.avg(Query.processing_time_ms)).scalar() or 0.0
        
        # Average tokens per query
        avg_tokens = base_query.filter(
            Query.total_tokens > 0
        ).with_entities(func.avg(Query.total_tokens)).scalar() or 0.0
        
        # Total cost
        total_cost = base_query.with_entities(
            func.sum(Query.estimated_cost)
        ).scalar() or 0.0
        
        # Top query types
        query_types = db.query(
            Query.query_type,
            func.count(Query.id).label('count')
        ).filter(
            Query.tenant_id == current_tenant.id,
            Query.created_at >= start_date
        ).group_by(Query.query_type).all()
        
        top_query_types = [
            {"type": qtype, "count": count} 
            for qtype, count in query_types
        ]
        
        # Average rating
        avg_rating = base_query.filter(
            Query.user_rating.isnot(None)
        ).with_entities(func.avg(Query.user_rating)).scalar()
        
        return QueryAnalytics(
            tenant_id=current_tenant.id,
            total_queries=total_queries,
            queries_today=queries_today,
            avg_processing_time_ms=float(avg_processing_time),
            avg_tokens_per_query=float(avg_tokens),
            total_cost=float(total_cost),
            top_query_types=top_query_types,
            avg_rating=float(avg_rating) if avg_rating else None,
            period_start=start_date,
            period_end=end_date
        )
        
    except Exception as e:
        logger.error(f"Failed to get query analytics: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get query analytics"
        )