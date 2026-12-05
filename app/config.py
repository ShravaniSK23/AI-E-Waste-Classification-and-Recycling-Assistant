import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, Field

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=BACKEND_DIR / ".env", override=False)

DEFAULT_MODEL_RELATIVE_PATH = "models/mobilenet_v2.onnx"
DEFAULT_MODEL_ID = "mobilenet_v2_ewaste_v1"
DEFAULT_CLASSIFICATION_MODE = "vision"
DEFAULT_CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_int(value: str | None, default: int) -> int:
    if value is None or not value.strip():
        return default
    return int(value.strip())


def _parse_float(value: str | None, default: float) -> float:
    if value is None or not value.strip():
        return default
    return float(value.strip())


def _parse_classification_mode(value: str | None) -> str:
    if not value or not value.strip():
        return DEFAULT_CLASSIFICATION_MODE
    normalized = value.strip().lower()
    if normalized in {"vision", "cnn"}:
        return normalized
    return normalized


def _parse_origins(value: str | None) -> list[str]:
    if not value or not value.strip():
        return list(DEFAULT_CORS_ORIGINS)
    origins = [origin.strip() for origin in value.split(",") if origin.strip()]
    # Disallow wildcard origins to enforce restricted CORS configuration.
    return [origin for origin in origins if origin != "*"] or list(DEFAULT_CORS_ORIGINS)


def _resolve_backend_path(raw_path: str) -> Path:
    path = Path(raw_path)
    if not path.is_absolute():
        return BACKEND_DIR / path
    return path


class Settings(BaseModel):
    """Application settings loaded from environment variables."""

    app_name: str = Field(default="AI E-Waste Classification & Recycling Assistant")
    app_version: str = Field(default="0.3.0")
    environment: str = Field(default="development")
    host: str = Field(default="127.0.0.1")
    port: int = Field(default=8000)

    cors_origins: list[str] = Field(
        default_factory=lambda: list(DEFAULT_CORS_ORIGINS)
    )

    max_upload_size_bytes: int = Field(default=5 * 1024 * 1024, gt=0)
    min_image_dimension: int = Field(default=16, ge=1)
    max_image_dimension: int = Field(default=10000, ge=16)

    recycling_data_path: Path = Field(
        default=BACKEND_DIR / "app" / "data" / "recycling_guidance.json"
    )

    # Active classification mode: 'vision' (Gemini multimodal) or 'cnn' (experimental ONNX)
    classification_mode: str = Field(default=DEFAULT_CLASSIFICATION_MODE)

    # Experimental pretrained ONNX MobileNetV2 classifier settings
    cnn_model_enabled: bool = Field(default=False)
    cnn_model_path: str = Field(default=DEFAULT_MODEL_RELATIVE_PATH)
    cnn_model_id: str = Field(default=DEFAULT_MODEL_ID)
    cnn_confidence_threshold: float = Field(default=0.60, ge=0.0, le=1.0)

    # Gemini LLM & Vision configuration (shared backend-only API key)
    llm_enabled: bool = Field(default=False)
    llm_provider: str = Field(default="")
    llm_model_name: str = Field(default="")
    llm_api_key: str = Field(default="", repr=False)
    llm_timeout_seconds: float = Field(default=25.0, gt=0.0)

    vision_model_name: str = Field(default="")
    vision_timeout_seconds: float = Field(default=30.0, gt=0.0)

    @property
    def resolved_cnn_model_path(self) -> Path | None:
        """Resolve the configured ONNX model path relative to the backend root."""
        raw = self.cnn_model_path.strip()
        if not raw:
            return None
        return _resolve_backend_path(raw)

    @property
    def resolved_vision_model_name(self) -> str:
        """Return explicit vision model name, or fall back to LLM_MODEL_NAME."""
        return self.vision_model_name.strip() or self.llm_model_name.strip()

    @property
    def is_cnn_configured(self) -> bool:
        """Whether experimental ONNX CNN settings are enabled and provide a path."""
        return bool(self.cnn_model_enabled and self.cnn_model_path.strip())

    @property
    def is_vision_configured(self) -> bool:
        """Whether Gemini multimodal vision classification is configured."""
        return bool(
            self.llm_provider.strip().lower() == "gemini"
            and self.llm_api_key.strip()
            and self.resolved_vision_model_name
        )

    @property
    def is_llm_configured(self) -> bool:
        """Whether Gemini assistant settings are enabled and populated."""
        return bool(
            self.llm_enabled
            and self.llm_provider.strip()
            and self.llm_api_key.strip()
        )


@lru_cache
def get_settings() -> Settings:
    """Load and cache settings from environment variables."""
    raw_data_path = os.getenv(
        "RECYCLING_DATA_PATH", "app/data/recycling_guidance.json"
    ).strip()
    data_path = _resolve_backend_path(raw_data_path)

    raw_model_path = os.getenv("CNN_MODEL_PATH")
    if raw_model_path is None:
        model_path = DEFAULT_MODEL_RELATIVE_PATH
    else:
        model_path = raw_model_path.strip()

    return Settings(
        app_name=os.getenv(
            "APP_NAME", "AI E-Waste Classification & Recycling Assistant"
        ),
        app_version=os.getenv("APP_VERSION", "0.3.0"),
        environment=os.getenv("ENVIRONMENT", "development"),
        host=os.getenv("HOST", "127.0.0.1"),
        port=_parse_int(os.getenv("PORT"), 8000),
        cors_origins=_parse_origins(os.getenv("CORS_ORIGINS")),
        max_upload_size_bytes=_parse_int(
            os.getenv("MAX_UPLOAD_SIZE_BYTES"), 5 * 1024 * 1024
        ),
        min_image_dimension=_parse_int(os.getenv("MIN_IMAGE_DIMENSION"), 16),
        max_image_dimension=_parse_int(os.getenv("MAX_IMAGE_DIMENSION"), 10000),
        recycling_data_path=data_path,
        classification_mode=_parse_classification_mode(
            os.getenv("CLASSIFICATION_MODE")
        ),
        cnn_model_enabled=_parse_bool(os.getenv("CNN_MODEL_ENABLED"), False),
        cnn_model_path=model_path,
        cnn_model_id=os.getenv("CNN_MODEL_ID", DEFAULT_MODEL_ID).strip()
        or DEFAULT_MODEL_ID,
        cnn_confidence_threshold=_parse_float(
            os.getenv("CNN_CONFIDENCE_THRESHOLD"), 0.60
        ),
        llm_enabled=_parse_bool(os.getenv("LLM_ENABLED"), False),
        llm_provider=os.getenv("LLM_PROVIDER", "").strip(),
        llm_model_name=os.getenv("LLM_MODEL_NAME", "").strip(),
        llm_api_key=os.getenv("LLM_API_KEY", "").strip(),
        llm_timeout_seconds=_parse_float(os.getenv("LLM_TIMEOUT_SECONDS"), 25.0),
        vision_model_name=os.getenv("VISION_MODEL_NAME", "").strip(),
        vision_timeout_seconds=_parse_float(
            os.getenv("VISION_TIMEOUT_SECONDS"), 30.0
        ),
    )
