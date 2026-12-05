import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import get_settings
from app.routes import assistant, classification, health, recycling
from app.schemas.classification import ErrorResponse
from app.services.classifier_service import ClassifierService
from app.utils.errors import AppError

logger = logging.getLogger("ewaste_backend")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Preload the experimental ONNX model only when CLASSIFICATION_MODE=cnn."""
    settings = get_settings()
    if settings.classification_mode == "cnn" and settings.is_cnn_configured:
        ClassifierService(settings).warm_up()
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Backend API for EcoSort AI E-Waste Classification & Recycling Assistant. "
            "Supports Gemini multimodal vision classification (production), experimental "
            "ONNX MobileNetV2 classification, CPCB-aligned recycling guidance, and "
            "context-aware Gemini Q&A."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    @app.exception_handler(AppError)
    async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
        body = ErrorResponse(
            error=exc.error_code,
            message=exc.message,
            details=exc.details,
        )
        return JSONResponse(status_code=exc.status_code, content=body.model_dump())

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = [
            {
                "loc": list(err.get("loc", [])),
                "msg": err.get("msg", "Invalid input"),
                "type": err.get("type", "value_error"),
            }
            for err in exc.errors()
        ]
        body = ErrorResponse(
            error="validation_error",
            message="Request validation failed.",
            details={"errors": sanitized_errors},
        )
        return JSONResponse(status_code=422, content=body.model_dump())

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(
        _: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        body = ErrorResponse(
            error="http_error",
            message=str(exc.detail),
        )
        return JSONResponse(status_code=exc.status_code, content=body.model_dump())

    @app.exception_handler(Exception)
    async def unexpected_error_handler(_: Request, exc: Exception) -> JSONResponse:
        logger.error("Unhandled application error: %s", type(exc).__name__)
        body = ErrorResponse(
            error="internal_server_error",
            message="An unexpected internal error occurred.",
        )
        return JSONResponse(status_code=500, content=body.model_dump())

    app.include_router(health.router, prefix="/api")
    app.include_router(classification.router, prefix="/api")
    app.include_router(recycling.router, prefix="/api")
    app.include_router(assistant.router, prefix="/api")

    return app


app = create_app()
