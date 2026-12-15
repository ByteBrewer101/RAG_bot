"""
Public SDK API routes.

These endpoints are authenticated via project publishable keys (X-Publishable-Key)
and are intended for end-user applications embedding the Convox SDK.
"""
import logging
import time
from collections import defaultdict, deque
from dataclasses import dataclass
from threading import Lock
from typing import Deque, Dict, Tuple
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.dependencies import (
    DatabaseDep,
    EmbeddingServiceDep,
    LLMServiceDep,
    ProjectServiceDep,
    SdkProjectDep,
    VectorServiceDep,
)
from app.models.project import Project
from app.models.query import Query, QueryResponse as QueryResponseModel
from app.models.tenant import Tenant, TenantUser
from app.schemas.query import ContextDocument, RAGResponse
from app.schemas.sdk import SDKChatRequest
import app.services.usage_service as usage_service

logger = logging.getLogger(__name__)

OUT_OF_CONTEXT_MESSAGE = "this conversation is out of context for me"

router = APIRouter(prefix="/sdk", tags=["SDK"])


# ---------------------------------------------------------------------------
# Basic in-process rate limiting (per publishable key + client IP)
# ---------------------------------------------------------------------------

_RATE_LIMIT_WINDOW_SECONDS = 60
_RATE_LIMIT_MAX_REQUESTS = 60
_rate_limit_lock = Lock()
_rate_limit_hits: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        # take first IP in XFF chain
        return forwarded.split(",")[0].strip() or "unknown"
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def enforce_sdk_rate_limit(request: Request, project: Project) -> None:
    now = time.time()
    key = (str(project.publishable_key), _client_ip(request))
    cutoff = now - _RATE_LIMIT_WINDOW_SECONDS

    with _rate_limit_lock:
        hits = _rate_limit_hits[key]
        while hits and hits[0] < cutoff:
            hits.popleft()
        if len(hits) >= _RATE_LIMIT_MAX_REQUESTS:
            retry_after = max(1, int(_RATE_LIMIT_WINDOW_SECONDS - (now - hits[0])))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded for this project key. Please retry shortly.",
                headers={"Retry-After": str(retry_after)},
            )
        hits.append(now)


# ---------------------------------------------------------------------------
# SDK context resolution
# ---------------------------------------------------------------------------


@dataclass
class SDKChatContext:
    project: Project
    tenant: Tenant
    attributed_user: TenantUser


def get_sdk_chat_context(
    project: SdkProjectDep,
    db: DatabaseDep,
) -> SDKChatContext:
    tenant = db.query(Tenant).filter(Tenant.id == project.tenant_id).first()
    if not tenant or not tenant.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Tenant is not active",
        )

    attributed_user = _resolve_attributed_user(db=db, project=project, tenant=tenant)
    return SDKChatContext(project=project, tenant=tenant, attributed_user=attributed_user)


def _resolve_attributed_user(db: Session, project: Project, tenant: Tenant) -> TenantUser:
    # 1) Project owner (creator) if active and same tenant
    if project.owner_id:
        owner = (
            db.query(TenantUser)
            .filter(
                TenantUser.id == project.owner_id,
                TenantUser.tenant_id == tenant.id,
                TenantUser.is_active == True,  # noqa: E712
            )
            .first()
        )
        if owner:
            return owner

    # 2) Fallback: earliest active admin in tenant
    admin = (
        db.query(TenantUser)
        .filter(
            TenantUser.tenant_id == tenant.id,
            TenantUser.is_active == True,  # noqa: E712
            TenantUser.role == "admin",
        )
        .order_by(TenantUser.created_at.asc())
        .first()
    )
    if admin:
        return admin

    # 3) Fallback: earliest active user in tenant
    user = (
        db.query(TenantUser)
        .filter(
            TenantUser.tenant_id == tenant.id,
            TenantUser.is_active == True,  # noqa: E712
        )
        .order_by(TenantUser.created_at.asc())
        .first()
    )
    if user:
        return user

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Project has no attributable tenant user; assign an owner or active tenant admin.",
    )


def _enforce_tenant_daily_quota(db: Session, tenant: Tenant) -> None:
    """
    Best-effort quota enforcement using Tenant.max_queries_per_day.
    """
    max_qpd = getattr(tenant, "max_queries_per_day", None)
    if not max_qpd or max_qpd <= 0:
        return

    from datetime import datetime

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    queries_today = (
        db.query(Query)
        .filter(
            Query.tenant_id == tenant.id,
            Query.created_at >= today_start,
        )
        .count()
    )
    if queries_today >= max_qpd:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Tenant daily query quota exceeded.",
        )


async def _retrieve_context(
    *,
    request: SDKChatRequest,
    ctx: SDKChatContext,
    vector_service: VectorServiceDep,
    embedding_service: EmbeddingServiceDep,
):
    collection_name = vector_service.get_project_collection_name(str(ctx.project.id))
    embedding_dimension = embedding_service.get_embedding_dimension(
        model_name=ctx.project.embedding_model
    )
    await vector_service.init_collection(
        collection_name=collection_name,
        embedding_dimension=embedding_dimension,
    )

    query_embedding = await embedding_service.embed_text(
        request.query,
        model_name=ctx.project.embedding_model,
    )

    filter_conditions = {"project_id": str(ctx.project.id)}
    search_results = await vector_service.search_documents(
        tenant_id=str(ctx.tenant.id),
        query_embedding=query_embedding,
        limit=request.max_chunks,
        score_threshold=request.score_threshold,
        filter_conditions=filter_conditions,
        collection_name=collection_name,
    )

    context_documents = []
    context_text_parts = []
    for result in search_results:
        context_doc = ContextDocument(
            chunk_id=str(result["id"]) if result.get("id") else str(uuid4()),
            document_id=str(result["document_id"]) if result.get("document_id") else str(uuid4()),
            score=result["score"],
            text=result["text"],
            source=result.get("source") or result.get("metadata", {}).get("filename") or "Unknown",
            page_number=result.get("page_number"),
            chunk_index=result["chunk_index"],
            doc_metadata=result.get("metadata", {}),
        )
        context_documents.append(context_doc)
        context_text_parts.append(result["text"])

    return context_documents, "\n\n".join(context_text_parts)


@router.post("/chat", response_model=RAGResponse)
async def sdk_chat(
    request: SDKChatRequest,
    raw_request: Request,
    db: DatabaseDep,
    vector_service: VectorServiceDep,
    llm_service: LLMServiceDep,
    embedding_service: EmbeddingServiceDep,
    project_service: ProjectServiceDep,  # kept for parity/future use
    ctx: SDKChatContext = Depends(get_sdk_chat_context),
):
    """
    Public SDK chat endpoint (non-streaming), authenticated by publishable key.
    """
    start_time = time.time()
    enforce_sdk_rate_limit(raw_request, ctx.project)
    _enforce_tenant_daily_quota(db, ctx.tenant)
    usage_service.enforce_project_quota(db, ctx.project.id)

    try:
        context_documents, context_used = await _retrieve_context(
            request=request,
            ctx=ctx,
            vector_service=vector_service,
            embedding_service=embedding_service,
        )

        llm_provider = ctx.project.llm_provider
        llm_model = ctx.project.llm_model

        top_score = max((float(doc.score) for doc in context_documents), default=0.0)
        if not context_documents or top_score < settings.rag_min_relevance_score:
            processing_time = (time.time() - start_time) * 1000
            query_record = Query(
                tenant_id=ctx.tenant.id,
                user_id=ctx.attributed_user.id,
                project_id=ctx.project.id,
                query_text=request.query,
                query_type="rag",
                processing_time_ms=processing_time,
                status="completed",
                retrieved_chunks_count=0,
                retrieved_documents=[],
                similarity_threshold=request.score_threshold,
                llm_provider=llm_provider,
                llm_model=llm_model,
                input_tokens=0,
                output_tokens=0,
                total_tokens=0,
                estimated_cost=0.0,
                session_id=request.session_id,
                conversation_turn=request.conversation_turn,
                query_metadata={
                    "source": "sdk",
                    "project_id": str(ctx.project.id),
                    "attributed_user_id": str(ctx.attributed_user.id),
                    "sdk_request": request.model_dump(mode="json"),
                    "out_of_context": True,
                    "top_retrieval_score": top_score,
                    "relevance_floor": settings.rag_min_relevance_score,
                },
            )
            db.add(query_record)
            db.commit()
            db.refresh(query_record)

            response_record = QueryResponseModel(
                query_id=query_record.id,
                response_text=OUT_OF_CONTEXT_MESSAGE,
                response_format="text",
                context_used="",
                context_chunks=[],
                confidence_score=0.0,
                source_attribution=[],
                contains_citations=False,
                fact_checked=False,
            )
            db.add(response_record)
            db.commit()

            logger.info(
                "SDK chat out of context for project %s: %s top_score=%s floor=%s",
                ctx.project.id, query_record.id, top_score, settings.rag_min_relevance_score,
            )
            return RAGResponse(
                query_id=query_record.id,
                query=request.query,
                response=OUT_OF_CONTEXT_MESSAGE,
                context_documents=[],
                context_used="",
                processing_time_ms=processing_time,
                llm_provider=llm_provider,
                llm_model=llm_model,
                input_tokens=0,
                output_tokens=0,
                total_tokens=0,
                estimated_cost=0.0,
                confidence_score=0.0,
                source_attribution=[],
                contains_citations=False,
                session_id=request.session_id,
                conversation_turn=request.conversation_turn,
                created_at=query_record.created_at,
            )

        llm_response = await llm_service.generate_rag_response(
            query=request.query,
            context_documents=[doc.dict() for doc in context_documents],
            provider=llm_provider,
            model=llm_model,
            system_prompt=request.system_prompt,
            temperature=request.temperature,
            max_tokens=request.max_tokens,
            stream=False,
        )

        processing_time = (time.time() - start_time) * 1000

        query_record = Query(
            tenant_id=ctx.tenant.id,
            user_id=ctx.attributed_user.id,
            project_id=ctx.project.id,
            query_text=request.query,
            query_type="rag",
            processing_time_ms=processing_time,
            status="completed",
            retrieved_chunks_count=len(context_documents),
            retrieved_documents=[str(doc.document_id) for doc in context_documents],
            similarity_threshold=request.score_threshold,
            llm_provider=llm_provider,
            llm_model=llm_model,
            input_tokens=llm_response.usage.get("prompt_tokens", 0),
            output_tokens=llm_response.usage.get("completion_tokens", 0),
            total_tokens=llm_response.usage.get("total_tokens", 0),
            estimated_cost=0.0,
            session_id=request.session_id,
            conversation_turn=request.conversation_turn,
            query_metadata={
                "source": "sdk",
                "project_id": str(ctx.project.id),
                "attributed_user_id": str(ctx.attributed_user.id),
                "sdk_request": request.model_dump(mode="json"),
            },
        )
        db.add(query_record)
        db.commit()
        db.refresh(query_record)

        response_record = QueryResponseModel(
            query_id=query_record.id,
            response_text=llm_response.content,
            response_format="text",
            context_used=context_used,
            context_chunks=[str(doc.chunk_id) for doc in context_documents],
            confidence_score=None,
            source_attribution=[doc.source for doc in context_documents],
            contains_citations=False,
            fact_checked=False,
        )
        db.add(response_record)
        db.commit()

        return RAGResponse(
            query_id=query_record.id,
            query=request.query,
            response=llm_response.content,
            context_documents=context_documents,
            context_used=context_used,
            processing_time_ms=processing_time,
            llm_provider=llm_provider,
            llm_model=llm_model,
            input_tokens=llm_response.usage.get("prompt_tokens", 0),
            output_tokens=llm_response.usage.get("completion_tokens", 0),
            total_tokens=llm_response.usage.get("total_tokens", 0),
            estimated_cost=0.0,
            confidence_score=None,
            source_attribution=list(set(doc.source for doc in context_documents)),
            contains_citations=False,
            session_id=request.session_id,
            conversation_turn=request.conversation_turn,
            created_at=query_record.created_at,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"SDK chat query failed: {e}", exc_info=True)
        try:
            failed_query = Query(
                tenant_id=ctx.tenant.id,
                user_id=ctx.attributed_user.id,
                project_id=ctx.project.id,
                query_text=request.query,
                query_type="rag",
                processing_time_ms=(time.time() - start_time) * 1000,
                status="failed",
                query_metadata={
                    "source": "sdk",
                    "project_id": str(ctx.project.id),
                    "attributed_user_id": str(ctx.attributed_user.id),
                    "error": str(e),
                    "sdk_request": request.model_dump(mode="json"),
                },
            )
            db.add(failed_query)
            db.commit()
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="SDK chat query failed",
        )


@router.post("/chat/stream")
async def sdk_chat_stream(
    request: SDKChatRequest,
    raw_request: Request,
    db: DatabaseDep,
    vector_service: VectorServiceDep,
    llm_service: LLMServiceDep,
    embedding_service: EmbeddingServiceDep,
    project_service: ProjectServiceDep,  # kept for parity/future use
    ctx: SDKChatContext = Depends(get_sdk_chat_context),
):
    """
    Public SDK chat endpoint (streaming), authenticated by publishable key.
    """
    enforce_sdk_rate_limit(raw_request, ctx.project)
    _enforce_tenant_daily_quota(db, ctx.tenant)
    usage_service.enforce_project_quota(db, ctx.project.id)

    try:
        context_documents, context_used = await _retrieve_context(
            request=request,
            ctx=ctx,
            vector_service=vector_service,
            embedding_service=embedding_service,
        )

        llm_provider = ctx.project.llm_provider
        llm_model = ctx.project.llm_model

        top_score = max((float(doc.score) for doc in context_documents), default=0.0)
        if not context_documents or top_score < settings.rag_min_relevance_score:
            logger.info(
                "SDK streaming chat out of context for project %s: top_score=%s floor=%s",
                ctx.project.id, top_score, settings.rag_min_relevance_score,
            )

            try:
                ooc_query = Query(
                    tenant_id=ctx.tenant.id,
                    user_id=ctx.attributed_user.id,
                    project_id=ctx.project.id,
                    query_text=request.query,
                    query_type="rag",
                    processing_time_ms=0.0,
                    status="completed",
                    retrieved_chunks_count=0,
                    retrieved_documents=[],
                    similarity_threshold=request.score_threshold,
                    llm_provider=llm_provider,
                    llm_model=llm_model,
                    input_tokens=0,
                    output_tokens=0,
                    total_tokens=0,
                    estimated_cost=0.0,
                    session_id=request.session_id,
                    conversation_turn=request.conversation_turn,
                    query_metadata={
                        "source": "sdk_stream",
                        "project_id": str(ctx.project.id),
                        "attributed_user_id": str(ctx.attributed_user.id),
                        "sdk_request": request.model_dump(mode="json"),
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
                logger.error("Failed to persist out-of-context SDK stream query usage", exc_info=True)

            async def out_of_context_stream():
                yield f"data: {OUT_OF_CONTEXT_MESSAGE}\n\n"
                yield "data: [DONE]\n\n"

            return StreamingResponse(
                out_of_context_stream(),
                media_type="text/plain",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "Content-Type": "text/plain; charset=utf-8",
                },
            )

        response_stream = await llm_service.generate_rag_response(
            query=request.query,
            context_documents=[doc.dict() for doc in context_documents],
            provider=llm_provider,
            model=llm_model,
            system_prompt=request.system_prompt,
            temperature=request.temperature,
            max_tokens=request.max_tokens,
            stream=True,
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
                logger.error(f"SDK streaming error: {e}", exc_info=True)
                yield f"data: [ERROR: {str(e)}]\n\n"
            finally:
                if completed:
                    try:
                        processing_time = (time.time() - started_at) * 1000
                        response_text = "".join(full_response_parts)
                        usage_query = Query(
                            tenant_id=ctx.tenant.id,
                            user_id=ctx.attributed_user.id,
                            project_id=ctx.project.id,
                            query_text=request.query,
                            query_type="rag",
                            processing_time_ms=processing_time,
                            status="completed",
                            retrieved_chunks_count=len(context_documents),
                            retrieved_documents=[str(doc.document_id) for doc in context_documents],
                            similarity_threshold=request.score_threshold,
                            llm_provider=llm_provider,
                            llm_model=llm_model,
                            input_tokens=0,
                            output_tokens=0,
                            total_tokens=0,
                            estimated_cost=0.0,
                            session_id=request.session_id,
                            conversation_turn=request.conversation_turn,
                            query_metadata={
                                "source": "sdk_stream",
                                "project_id": str(ctx.project.id),
                                "attributed_user_id": str(ctx.attributed_user.id),
                                "sdk_request": request.model_dump(mode="json"),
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
                                context_used=context_used,
                                context_chunks=[str(doc.chunk_id) for doc in context_documents],
                                confidence_score=None,
                                source_attribution=list({doc.source for doc in context_documents}),
                                contains_citations=False,
                                fact_checked=False,
                            )
                        )
                        db.commit()
                    except Exception:
                        db.rollback()
                        logger.error("Failed to persist completed SDK stream query usage", exc_info=True)

        return StreamingResponse(
            stream_generator(),
            media_type="text/plain",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Content-Type": "text/plain; charset=utf-8",
            },
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"SDK streaming chat query failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="SDK streaming chat query failed",
        )
