"""
Configuration settings for the Multi-Tenant RAG System
"""
from functools import lru_cache
from typing import List, Optional, Union
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings with environment variable support"""
    
    # Application Info
    app_name: str = Field(default="Multi-Tenant RAG System", env="APP_NAME")
    app_version: str = Field(default="1.0.0", env="APP_VERSION")
    debug: bool = Field(default=False, env="DEBUG")
    app_env: str = Field(default="development", env="APP_ENV")
    
    # Database Configuration
    database_url: str = Field(env="DATABASE_URL")
    redis_url: Optional[str] = Field(default=None, env="REDIS_URL")
    
    # Qdrant Configuration
    qdrant_host: str = Field(default="localhost", env="QDRANT_HOST")
    qdrant_port: int = Field(default=6333, env="QDRANT_PORT")
    qdrant_api_key: Optional[str] = Field(default=None, env="QDRANT_API_KEY")
    
    # Authentication
    jwt_secret_key: str = Field(env="JWT_SECRET_KEY")
    jwt_algorithm: str = Field(default="HS256", env="JWT_ALGORITHM")
    jwt_expire_minutes: int = Field(default=30, env="JWT_EXPIRE_MINUTES")
    
    # LLM Configuration
    openai_api_key: Optional[str] = Field(default=None, env="OPENAI_API_KEY")
    anthropic_api_key: Optional[str] = Field(default=None, env="ANTHROPIC_API_KEY")
    gemini_api_key: Optional[str] = Field(default=None, env="GEMINI_API_KEY")
    default_llm_provider: str = Field(default="openai", env="DEFAULT_LLM_PROVIDER")

    # LLM model catalogs (comma-separated). Only these models are selectable/exposed.
    openai_models: str = Field(
        default="gpt-3.5-turbo,gpt-3.5-turbo-16k,gpt-4,gpt-4-32k,gpt-4-turbo-preview",
        env="OPENAI_MODELS",
    )
    anthropic_models: str = Field(
        default="claude-3-sonnet-20240229,claude-3-opus-20240229,claude-3-haiku-20240307",
        env="ANTHROPIC_MODELS",
    )
    google_models: str = Field(
        default="gemini-3.5-flash-lite",
        env="GOOGLE_MODELS",
    )
    local_models: str = Field(
        default="llama3.2",
        env="LOCAL_MODELS",
    )
    
    # Embedding Configuration
    embedding_model: str = Field(
        default="sentence-transformers/all-MiniLM-L6-v2", 
        env="EMBEDDING_MODEL"
    )
    embedding_dimension: int = Field(default=384, env="EMBEDDING_DIMENSION")

    # RAG Retrieval Configuration
    rag_min_relevance_score: float = Field(
        default=0.2,
        ge=0.0,
        le=1.0,
        env="RAG_MIN_RELEVANCE_SCORE",
        description="Minimum top similarity score required to consider retrieved context relevant; below this the chat is treated as out of context.",
    )

    # Query quota
    unlimited: bool = Field(
        default=False,
        description="When true, project query quota is not enforced (responses continue) but usage is still tracked and shown.",
    )
    project_query_limit: int = Field(
        default=30,
        ge=1,
        description="Hard cap of successfully answered queries per project.",
    )
    
    # Security
    allowed_hosts: Union[List[str], str] = Field(
        default=["localhost", "127.0.0.1", "0.0.0.0"], 
        env="ALLOWED_HOSTS"
    )
    
    # File Upload
    max_file_size_mb: int = Field(default=10, env="MAX_FILE_SIZE_MB")
    upload_dir: str = Field(default="./uploads", env="UPLOAD_DIR")
    allowed_file_types: Union[List[str], str] = Field(
        default=["pdf", "txt", "docx"], 
        env="ALLOWED_FILE_TYPES"
    )
    
    @field_validator('allowed_hosts', mode='before')
    @classmethod
    def parse_allowed_hosts(cls, v):
        if isinstance(v, str):
            return [host.strip() for host in v.split(',') if host.strip()]
        return v
    
    @field_validator('allowed_file_types', mode='before')
    @classmethod
    def parse_allowed_file_types(cls, v):
        if isinstance(v, str):
            return [file_type.strip() for file_type in v.split(',') if file_type.strip()]
        return v
    
    # Logging
    log_level: str = Field(default="INFO", env="LOG_LEVEL")
    log_format: str = Field(default="json", env="LOG_FORMAT")
    
    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()


# Global settings instance
settings = get_settings()