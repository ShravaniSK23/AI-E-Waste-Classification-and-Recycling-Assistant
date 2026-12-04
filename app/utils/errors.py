from typing import Any


class AppError(Exception):
    """Base application exception mapped to structured HTTP error responses."""

    def __init__(
        self,
        message: str,
        status_code: int = 500,
        error_code: str = "internal_error",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
        self.details = details


class ImageValidationError(AppError):
    """Raised when an uploaded image fails validation."""

    def __init__(
        self,
        message: str,
        status_code: int = 400,
        error_code: str = "invalid_image",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=status_code,
            error_code=error_code,
            details=details,
        )


class ServiceNotConfiguredError(AppError):
    """Raised when an optional or future ML/LLM integration is not configured."""

    def __init__(
        self,
        message: str,
        error_code: str = "service_not_configured",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=503,
            error_code=error_code,
            details=details,
        )


class CategoryNotFoundError(AppError):
    """Raised when a requested recycling category does not exist."""

    def __init__(
        self,
        category: str,
        available_categories: list[str] | None = None,
    ) -> None:
        details = (
            {"available_categories": available_categories}
            if available_categories is not None
            else None
        )
        super().__init__(
            message=f"No recycling guidance found for category '{category}'.",
            status_code=404,
            error_code="category_not_found",
            details=details,
        )

