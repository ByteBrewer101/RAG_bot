"""
Modular LLM service supporting multiple providers (OpenAI, Anthropic, local models)
"""
import json
import logging
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional, AsyncGenerator, Union
from dataclasses import dataclass

# LLM Provider imports
import openai
import anthropic
import httpx
from google import genai
from google.genai import types as genai_types
from app.config import settings

logger = logging.getLogger(__name__)


def _parse_csv_models(value: Optional[str], fallback: List[str]) -> List[str]:
    """Parse a comma-separated model list from config, with fallback."""
    if not value:
        return fallback
    models = [m.strip() for m in value.split(",") if m.strip()]
    return models or fallback


@dataclass
class LLMResponse:
    """Standardized LLM response format"""
    content: str
    usage: Dict[str, int]
    model: str
    provider: str
    finish_reason: str
    metadata: Dict[str, Any]


class BaseLLMProvider(ABC):
    """Abstract base class for LLM providers"""
    
    @abstractmethod
    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        model: str,
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> LLMResponse:
        """Generate response from LLM"""
        pass
    
    @abstractmethod
    async def generate_stream(
        self,
        messages: List[Dict[str, str]],
        model: str,
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Generate streaming response from LLM"""
        pass
    
    @abstractmethod
    def get_available_models(self) -> List[str]:
        """Get list of available models"""
        pass


class OpenAIProvider(BaseLLMProvider):
    """OpenAI API provider"""
    
    def __init__(self, api_key: str):
        self.client = openai.AsyncOpenAI(api_key=api_key)
        self.provider_name = "openai"
    
    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        model: str = "gpt-3.5-turbo",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> LLMResponse:
        """Generate response using OpenAI API"""
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                **kwargs
            )
            
            choice = response.choices[0]
            usage = {
                "prompt_tokens": response.usage.prompt_tokens,
                "completion_tokens": response.usage.completion_tokens,
                "total_tokens": response.usage.total_tokens
            }
            
            return LLMResponse(
                content=choice.message.content,
                usage=usage,
                model=response.model,
                provider=self.provider_name,
                finish_reason=choice.finish_reason,
                metadata={"response_id": response.id}
            )
            
        except Exception as e:
            logger.error(f"OpenAI API error: {e}")
            raise
    
    async def generate_stream(
        self,
        messages: List[Dict[str, str]],
        model: str = "gpt-3.5-turbo",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Generate streaming response using OpenAI API"""
        try:
            response = await self.client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
                **kwargs
            )
            
            async for chunk in response:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
                    
        except Exception as e:
            logger.error(f"OpenAI streaming error: {e}")
            raise
    
    def get_available_models(self) -> List[str]:
        """Get list of available OpenAI models"""
        return _parse_csv_models(
            getattr(settings, "openai_models", None),
            ["gpt-3.5-turbo", "gpt-3.5-turbo-16k", "gpt-4", "gpt-4-32k", "gpt-4-turbo-preview"],
        )


class AnthropicProvider(BaseLLMProvider):
    """Anthropic Claude API provider"""
    
    def __init__(self, api_key: str):
        self.client = anthropic.AsyncAnthropic(api_key=api_key)
        self.provider_name = "anthropic"
    
    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        model: str = "claude-3-sonnet-20240229",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> LLMResponse:
        """Generate response using Anthropic API"""
        try:
            # Convert OpenAI format to Anthropic format
            system_message = ""
            claude_messages = []
            
            for msg in messages:
                if msg["role"] == "system":
                    system_message = msg["content"]
                elif msg["role"] in ["user", "assistant"]:
                    claude_messages.append(msg)
            
            response = await self.client.messages.create(
                model=model,
                max_tokens=max_tokens,
                temperature=temperature,
                system=system_message,
                messages=claude_messages,
                **kwargs
            )
            
            usage = {
                "prompt_tokens": response.usage.input_tokens,
                "completion_tokens": response.usage.output_tokens,
                "total_tokens": response.usage.input_tokens + response.usage.output_tokens
            }
            
            return LLMResponse(
                content=response.content[0].text,
                usage=usage,
                model=response.model,
                provider=self.provider_name,
                finish_reason=response.stop_reason,
                metadata={"response_id": response.id}
            )
            
        except Exception as e:
            logger.error(f"Anthropic API error: {e}")
            raise
    
    async def generate_stream(
        self,
        messages: List[Dict[str, str]],
        model: str = "claude-3-sonnet-20240229",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Generate streaming response using Anthropic API"""
        try:
            # Convert OpenAI format to Anthropic format
            system_message = ""
            claude_messages = []
            
            for msg in messages:
                if msg["role"] == "system":
                    system_message = msg["content"]
                elif msg["role"] in ["user", "assistant"]:
                    claude_messages.append(msg)
            
            async with self.client.messages.stream(
                model=model,
                max_tokens=max_tokens,
                temperature=temperature,
                system=system_message,
                messages=claude_messages,
                **kwargs
            ) as stream:
                async for text in stream.text_stream:
                    yield text
                    
        except Exception as e:
            logger.error(f"Anthropic streaming error: {e}")
            raise
    
    def get_available_models(self) -> List[str]:
        """Get list of available Anthropic models"""
        return _parse_csv_models(
            getattr(settings, "anthropic_models", None),
            ["claude-3-sonnet-20240229", "claude-3-opus-20240229", "claude-3-haiku-20240307"],
        )


class GoogleProvider(BaseLLMProvider):
    """Google Gemini API provider"""

    def __init__(self, api_key: str):
        self.client = genai.Client(api_key=api_key)
        self.provider_name = "google"

    def _build_contents_and_system(
        self, messages: List[Dict[str, str]]
    ) -> tuple[List[genai_types.Content], Optional[str]]:
        """Convert OpenAI-style messages to Gemini contents + system instruction."""
        system_parts: List[str] = []
        contents: List[genai_types.Content] = []

        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "system":
                if content:
                    system_parts.append(content)
                continue

            gemini_role = "model" if role == "assistant" else "user"
            contents.append(
                genai_types.Content(
                    role=gemini_role,
                    parts=[genai_types.Part.from_text(text=content)],
                )
            )

        system_instruction = "\n\n".join(system_parts) if system_parts else None
        return contents, system_instruction

    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        model: str = "gemini-3.5-flash-lite",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> LLMResponse:
        """Generate response using Google Gemini API"""
        try:
            contents, system_instruction = self._build_contents_and_system(messages)
            config = genai_types.GenerateContentConfig(
                temperature=temperature,
                max_output_tokens=max_tokens,
                system_instruction=system_instruction,
            )
            response = await self.client.aio.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )

            usage_meta = getattr(response, "usage_metadata", None)
            prompt_tokens = int(getattr(usage_meta, "prompt_token_count", 0) or 0)
            completion_tokens = int(getattr(usage_meta, "candidates_token_count", 0) or 0)
            total_tokens = int(getattr(usage_meta, "total_token_count", 0) or 0)
            if total_tokens == 0:
                total_tokens = prompt_tokens + completion_tokens

            finish_reason = None
            candidates = getattr(response, "candidates", None) or []
            if candidates:
                finish_reason = getattr(candidates[0], "finish_reason", None)
                if finish_reason is not None and not isinstance(finish_reason, str):
                    finish_reason = str(finish_reason)

            return LLMResponse(
                content=response.text or "",
                usage={
                    "prompt_tokens": prompt_tokens,
                    "completion_tokens": completion_tokens,
                    "total_tokens": total_tokens,
                },
                model=getattr(response, "model_version", None) or model,
                provider=self.provider_name,
                finish_reason=finish_reason or "stop",
                metadata={"response_id": getattr(response, "response_id", None)},
            )
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            raise

    async def generate_stream(
        self,
        messages: List[Dict[str, str]],
        model: str = "gemini-3.5-flash-lite",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Generate streaming response using Google Gemini API"""
        try:
            contents, system_instruction = self._build_contents_and_system(messages)
            config = genai_types.GenerateContentConfig(
                temperature=temperature,
                max_output_tokens=max_tokens,
                system_instruction=system_instruction,
            )
            stream = await self.client.aio.models.generate_content_stream(
                model=model,
                contents=contents,
                config=config,
            )
            async for chunk in stream:
                text = getattr(chunk, "text", None)
                if text:
                    yield text
        except Exception as e:
            logger.error(f"Gemini streaming error: {e}")
            raise

    def get_available_models(self) -> List[str]:
        """Get list of available Google Gemini models"""
        return _parse_csv_models(getattr(settings, "google_models", None), ["gemini-3.5-flash-lite"])


class LocalLLMProvider(BaseLLMProvider):
    """Local LLM provider backed by Ollama (e.g. llama3.2)"""

    def __init__(self, base_url: str = None, model: str = None):
        self.base_url = (
            base_url or getattr(settings, "ollama_base_url", "http://localhost:11434")
        ).rstrip("/")
        self.model = model or getattr(settings, "ollama_model", "llama3.2")
        self.provider_name = "local"
        self._client = None

    @property
    def client(self):
        if self._client is None:
            self._client = httpx.AsyncClient(base_url=self.base_url, timeout=120.0)
        return self._client

    def get_available_models(self) -> List[str]:
        """Get list of available local models"""
        configured = _parse_csv_models(getattr(settings, "local_models", None), [self.model or "llama3.2"])
        # Ensure the configured default local model is present.
        if self.model and self.model not in configured:
            configured.insert(0, self.model)
        # Deduplicate while preserving order.
        seen = set()
        out: List[str] = []
        for m in configured:
            if m not in seen:
                seen.add(m)
                out.append(m)
        return out or [self.model or "llama3.2"]

    def _build_ollama_payload(
        self,
        messages: List[Dict[str, str]],
        model: str,
        temperature: float,
        max_tokens: int,
        stream: bool,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Build Ollama /api/chat payload with explicit system prompt.

        Extracts the system message from messages and passes it as the
        top-level ``system`` field (the idiomatic Ollama way), keeping the
        remaining user/assistant messages in ``messages``.
        """
        system_prompt = ""
        chat_messages = []
        for msg in messages:
            if msg.get("role") == "system":
                system_prompt = msg.get("content", "")
            else:
                chat_messages.append(msg)

        return {
            "model": model or self.model,
            "system": system_prompt,
            "messages": chat_messages,
            "stream": stream,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens,
                **kwargs.get("options", {})
            }
        }

    async def generate_response(
        self,
        messages: List[Dict[str, str]],
        model: str = "llama3.2",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> LLMResponse:
        """Generate response using Ollama local model"""
        try:
            payload = self._build_ollama_payload(
                messages, model, temperature, max_tokens, stream=False, **kwargs
            )
            response = await self.client.post("/api/chat", json=payload)
            response.raise_for_status()
            data = response.json()

            message = data.get("message", {})
            return LLMResponse(
                content=message.get("content", ""),
                usage={
                    "prompt_tokens": data.get("prompt_eval_count", 0),
                    "completion_tokens": data.get("eval_count", 0),
                    "total_tokens": data.get("prompt_eval_count", 0) + data.get("eval_count", 0)
                },
                model=data.get("model", model or self.model),
                provider=self.provider_name,
                finish_reason=data.get("done_reason", "stop"),
                metadata={
                    "created_at": data.get("created_at", ""),
                    "done": data.get("done"),
                    "total_duration": data.get("total_duration", 0)
                }
            )
        except Exception as e:
            logger.error(f"Ollama API error: {e}")
            raise

    async def generate_stream(
        self,
        messages: List[Dict[str, str]],
        model: str = "llama3.2",
        temperature: float = 0.7,
        max_tokens: int = 1000,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Generate streaming response using Ollama local model"""
        try:
            payload = self._build_ollama_payload(
                messages, model, temperature, max_tokens, stream=True, **kwargs
            )
            async with self.client.stream("POST", "/api/chat", json=payload) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    chunk = json.loads(line)
                    message = chunk.get("message", {})
                    if message.get("content"):
                        yield message["content"]
                    if chunk.get("done"):
                        break
        except Exception as e:
            logger.error(f"Ollama streaming error: {e}")
            raise


class LLMService:
    """
    Main LLM service that manages multiple providers and handles RAG responses
    """
    
    def __init__(self):
        self.providers = {}
        self._initialize_providers()
        self.default_provider = settings.default_llm_provider
    
    def _initialize_providers(self):
        """Initialize available LLM providers"""
        # Initialize OpenAI provider
        if settings.openai_api_key:
            self.providers["openai"] = OpenAIProvider(settings.openai_api_key)
            logger.info("OpenAI provider initialized")
        
        # Initialize Anthropic provider
        if settings.anthropic_api_key:
            self.providers["anthropic"] = AnthropicProvider(settings.anthropic_api_key)
            logger.info("Anthropic provider initialized")

        # Initialize Google Gemini provider
        if settings.gemini_api_key:
            self.providers["google"] = GoogleProvider(settings.gemini_api_key)
            logger.info("Google Gemini provider initialized")
        
        # Initialize local provider only in development/dev environments
        env = (getattr(settings, "app_env", "development") or "development").lower()
        if env in ("dev", "development", "local"):
            self.providers["local"] = LocalLLMProvider()
            logger.info("Local provider initialized (Ollama) - dev mode")
        else:
            logger.info("Local provider (Ollama) disabled in %s mode", settings.app_env)
    
    def get_provider(self, provider_name: str) -> BaseLLMProvider:
        """Get LLM provider by name"""
        if provider_name not in self.providers:
            raise ValueError(f"Provider '{provider_name}' not available")
        return self.providers[provider_name]
    
    def build_rag_prompt(
        self,
        query: str,
        context_documents: List[Dict[str, Any]],
        system_prompt: Optional[str] = None
    ) -> List[Dict[str, str]]:
        """
        Build RAG prompt with retrieved context
        """
        if system_prompt is None:
            system_prompt = """You are a helpful AI assistant. Use the provided context to answer the user's question accurately and comprehensively. If the context doesn't contain enough information to answer the question, please say so clearly.

Guidelines:
- Base your answer primarily on the provided context
- Be factual and precise
- If you're uncertain about something, acknowledge it
- Cite relevant parts of the context when appropriate
- If the context is insufficient, clearly state that limitation"""
        
        # Build context section
        context_text = ""
        if context_documents:
            context_text = "\n\nContext Documents:\n"
            for i, doc in enumerate(context_documents, 1):
                source = doc.get("source", "Unknown")
                text = doc.get("text", "")
                context_text += f"\n[Document {i} - {source}]\n{text}\n"
        
        # Build messages
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Question: {query}{context_text}"}
        ]
        
        return messages
    
    async def generate_rag_response(
        self,
        query: str,
        context_documents: List[Dict[str, Any]],
        provider: str = None,
        model: str = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1000,
        stream: bool = False
    ) -> Union[LLMResponse, AsyncGenerator[str, None]]:
        """
        Generate RAG response with retrieved context
        """
        # Use default provider if not specified
        if provider is None:
            provider = self.default_provider
        
        # Get provider instance
        llm_provider = self.get_provider(provider)
        
        # Use default model for provider if not specified
        if model is None:
            available_models = llm_provider.get_available_models()
            model = available_models[0] if available_models else "default"
        
        # Build RAG prompt
        messages = self.build_rag_prompt(query, context_documents, system_prompt)
        
        # Generate response
        if stream:
            return llm_provider.generate_stream(
                messages=messages,
                model=model,
                temperature=temperature,
                max_tokens=max_tokens
            )
        else:
            return await llm_provider.generate_response(
                messages=messages,
                model=model,
                temperature=temperature,
                max_tokens=max_tokens
            )
    
    def get_available_providers(self) -> List[str]:
        """Get list of available providers"""
        return list(self.providers.keys())
    
    def get_provider_models(self, provider: str) -> List[str]:
        """Get available models for a provider"""
        if provider not in self.providers:
            return []
        return self.providers[provider].get_available_models()