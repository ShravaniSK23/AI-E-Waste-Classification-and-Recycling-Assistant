from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

from fastapi import UploadFile
from PIL import Image, UnidentifiedImageError

from app.config import Settings
from app.schemas.classification import ImageMetadata
from app.utils.errors import ImageValidationError

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}


@dataclass(frozen=True)
class ValidatedImage:
    """Container for a validated image upload prior to future CNN preprocessing."""

    metadata: ImageMetadata
    raw_bytes: bytes


def _normalize_content_type(content_type: str | None) -> str:
    if not content_type:
        return ""
    return content_type.split(";", maxsplit=1)[0].strip().lower()


def validate_image_bytes(
    data: bytes,
    filename: str | None,
    content_type: str | None,
    settings: Settings,
) -> ValidatedImage:
    """Validate uploaded image size, type, readability, format, and dimensions.

    Does not perform any CNN preprocessing (resizing/normalization is deferred
    to model integration).
    """
    if not data:
        raise ImageValidationError(
            message="Uploaded file is empty.",
            status_code=400,
            error_code="empty_file",
        )

    size_bytes = len(data)
    if size_bytes > settings.max_upload_size_bytes:
        raise ImageValidationError(
            message=(
                f"Uploaded file exceeds maximum allowed size of "
                f"{settings.max_upload_size_bytes} bytes."
            ),
            status_code=413,
            error_code="file_too_large",
            details={
                "max_upload_size_bytes": settings.max_upload_size_bytes,
                "received_bytes": size_bytes,
            },
        )

    extension = Path(filename).suffix.lower() if filename else ""
    if extension and extension not in ALLOWED_EXTENSIONS:
        raise ImageValidationError(
            message="Unsupported file extension. Allowed types: JPEG, JPG, PNG, WEBP.",
            status_code=415,
            error_code="unsupported_file_type",
            details={"allowed_extensions": sorted(ALLOWED_EXTENSIONS)},
        )

    normalized_ct = _normalize_content_type(content_type)
    if (
        normalized_ct
        and normalized_ct != "application/octet-stream"
        and normalized_ct not in ALLOWED_CONTENT_TYPES
    ):
        raise ImageValidationError(
            message="Unsupported media type. Allowed types: image/jpeg, image/png, image/webp.",
            status_code=415,
            error_code="unsupported_media_type",
            details={"allowed_content_types": sorted(ALLOWED_CONTENT_TYPES)},
        )

    try:
        with Image.open(BytesIO(data)) as img:
            img.verify()

        with Image.open(BytesIO(data)) as img:
            detected_format = (img.format or "").upper()
            if detected_format not in ALLOWED_PIL_FORMATS:
                raise ImageValidationError(
                    message=(
                        f"Unsupported image format '{detected_format or 'unknown'}'. "
                        "Allowed formats: JPEG, PNG, WEBP."
                    ),
                    status_code=415,
                    error_code="unsupported_image_format",
                )

            width, height = img.size
            if (
                width < settings.min_image_dimension
                or height < settings.min_image_dimension
                or width > settings.max_image_dimension
                or height > settings.max_image_dimension
            ):
                raise ImageValidationError(
                    message=(
                        f"Image dimensions ({width}x{height}) are outside allowed bounds "
                        f"({settings.min_image_dimension}..{settings.max_image_dimension})."
                    ),
                    status_code=400,
                    error_code="invalid_image_dimensions",
                    details={
                        "width": width,
                        "height": height,
                        "min_dimension": settings.min_image_dimension,
                        "max_dimension": settings.max_image_dimension,
                    },
                )

            # Decode pixel data to catch truncated or corrupted image payloads.
            img.load()
    except ImageValidationError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError, ValueError) as exc:
        raise ImageValidationError(
            message="Uploaded file is corrupted or is not a valid readable image.",
            status_code=400,
            error_code="invalid_or_corrupted_image",
        ) from exc

    metadata = ImageMetadata(
        filename=Path(filename).name if filename else None,
        content_type=normalized_ct or None,
        format=detected_format,
        width=width,
        height=height,
        size_bytes=size_bytes,
    )
    return ValidatedImage(metadata=metadata, raw_bytes=data)


async def validate_uploaded_image(
    file: UploadFile,
    settings: Settings,
) -> ValidatedImage:
    """Read an uploaded FastAPI file and validate it as a supported image."""
    raw_bytes = await file.read()
    return validate_image_bytes(
        data=raw_bytes,
        filename=file.filename,
        content_type=file.content_type,
        settings=settings,
    )

