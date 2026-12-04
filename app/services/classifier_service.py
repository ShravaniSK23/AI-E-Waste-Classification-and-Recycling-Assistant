import logging
import threading
import time
from dataclasses import dataclass, field
from io import BytesIO
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageOps

from app.config import Settings
from app.schemas.classification import IntegrationStatus, PredictionCandidate
from app.utils.errors import AppError, ServiceNotConfiguredError
from app.utils.image_validator import ValidatedImage

logger = logging.getLogger("ewaste_backend.classifier")

# Exact class index mapping from reference repository (train_mobilenet.py / app.py)
CLASS_LABELS: tuple[str, ...] = (
    "mobile_phone",
    "charger_cable",
    "earphones",
    "circuit_board",
)
MODEL_INPUT_SIZE: tuple[int, int] = (96, 96)
TOP_K_PREDICTIONS = 3

_MODEL_LOCK = threading.Lock()
_MODEL_CACHE: dict[Path, Any] = {}
_MODEL_LOAD_ERRORS: dict[Path, str] = {}


@dataclass(frozen=True)
class ClassificationResult:
    """Internal prediction result produced by the configured classifier."""

    predicted_category: str
    confidence: float
    is_confident: bool
    confidence_threshold: float
    model_id: str
    inference_time_ms: float
    top_predictions: list[PredictionCandidate] = field(default_factory=list)
    uncertainty_notice: str | None = None
    uncertainty_method: str | None = None


@dataclass(frozen=True)
class _OnnxModelRunner:
    """Thread-safe ONNX Runtime inference wrapper."""

    session: Any
    input_name: str
    output_name: str

    def __call__(self, batch: np.ndarray, training: bool = False) -> np.ndarray:
        _ = training
        outputs = self.session.run([self.output_name], {self.input_name: batch})
        return np.asarray(outputs[0], dtype=np.float64)


def clear_model_cache() -> None:
    """Clear cached model instances (primarily for testing)."""
    with _MODEL_LOCK:
        _MODEL_CACHE.clear()
        _MODEL_LOAD_ERRORS.clear()


def _load_onnx_model(model_path: Path) -> _OnnxModelRunner:
    """Load an ONNX model using ONNX Runtime (GPU if compatible, else CPU)."""
    try:
        import onnxruntime as ort
    except ImportError as exc:
        raise AppError(
            message=(
                "ONNX Runtime is not installed. Install dependencies from "
                "requirements.txt to enable image classification."
            ),
            status_code=503,
            error_code="classifier_runtime_unavailable",
        ) from exc

    available = ort.get_available_providers()
    providers: list[str] = []
    if "CUDAExecutionProvider" in available:
        providers.append("CUDAExecutionProvider")
    if "DmlExecutionProvider" in available:
        providers.append("DmlExecutionProvider")
    providers.append("CPUExecutionProvider")

    logger.info("Loading ONNX model from %s (providers=%s)", model_path, providers)
    try:
        session = ort.InferenceSession(str(model_path), providers=providers)
    except Exception as exc:
        raise AppError(
            message=f"Failed to load classification model from '{model_path.name}'.",
            status_code=500,
            error_code="classifier_model_load_error",
            details={"reason": type(exc).__name__},
        ) from exc

    inputs = session.get_inputs()
    outputs = session.get_outputs()
    if len(inputs) != 1 or len(outputs) != 1:
        raise AppError(
            message="Incompatible ONNX model signature; expected 1 input and 1 output.",
            status_code=500,
            error_code="classifier_model_incompatible",
        )

    in_shape = inputs[0].shape
    out_shape = outputs[0].shape
    if len(in_shape) == 4 and tuple(in_shape[1:]) != (96, 96, 3):
        raise AppError(
            message=(
                f"Incompatible model input shape {in_shape}; expected "
                "['batch', 96, 96, 3]."
            ),
            status_code=500,
            error_code="classifier_model_incompatible",
        )
    if len(out_shape) == 2 and out_shape[1] not in (None, len(CLASS_LABELS)):
        raise AppError(
            message=(
                f"Incompatible model output dimension {out_shape}; expected "
                f"{len(CLASS_LABELS)} classes."
            ),
            status_code=500,
            error_code="classifier_model_incompatible",
        )

    return _OnnxModelRunner(
        session=session,
        input_name=inputs[0].name,
        output_name=outputs[0].name,
    )


def _load_model_from_path(model_path: Path) -> Any:
    """Load the classification model from disk based on its artifact format."""
    suffix = model_path.suffix.lower()
    if suffix == ".onnx":
        return _load_onnx_model(model_path)

    raise AppError(
        message=(
            f"Unsupported model format '{suffix}'. Expected an '.onnx' artifact "
            "(convert '.keras' via scripts/convert_keras_to_onnx.py)."
        ),
        status_code=500,
        error_code="classifier_model_incompatible",
    )


def preprocess_image_for_mobilenet(raw_bytes: bytes) -> np.ndarray:
    """Preprocess validated image bytes to match the reference MobileNetV2 pipeline.

    Matches `predict_single_image` in the reference repository:
    - Apply EXIF orientation if present
    - Convert to 3-channel RGB
    - Resize to 96x96
    - Keep float32 pixel values in [0, 255] because the exported model graph
      embeds `preprocess_input` (`x / 127.5 - 1.0`)
    - Add batch dimension -> shape (1, 96, 96, 3)
    """
    with Image.open(BytesIO(raw_bytes)) as img:
        oriented = ImageOps.exif_transpose(img)
        rgb = oriented.convert("RGB")
        resized = rgb.resize(MODEL_INPUT_SIZE)
        arr = np.asarray(resized, dtype=np.float32)

    if arr.shape != (MODEL_INPUT_SIZE[1], MODEL_INPUT_SIZE[0], 3):
        raise AppError(
            message=f"Preprocessed image tensor has unexpected shape {arr.shape}.",
            status_code=500,
            error_code="preprocessing_failed",
        )
    return np.expand_dims(arr, axis=0)


class ClassifierService:
    """Service for pretrained MobileNetV2 e-waste image classification."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def is_configured(self) -> bool:
        """Return True when the classifier is enabled and a model path is set."""
        return self._settings.is_cnn_configured

    def _get_or_load_model(self) -> Any:
        if not self.is_configured():
            raise ServiceNotConfiguredError(
                message=(
                    "Image classifier is not configured. Enable CNN_MODEL_ENABLED "
                    "and set CNN_MODEL_PATH before requesting predictions."
                ),
                error_code="classifier_not_configured",
            )

        model_path = self._settings.resolved_cnn_model_path
        if model_path is None or not model_path.is_file():
            raise ServiceNotConfiguredError(
                message=(
                    "Pretrained classification model file was not found at the "
                    "configured path."
                ),
                error_code="classifier_model_missing",
                details={"model_path": str(model_path) if model_path else ""},
            )

        resolved = model_path.resolve()
        cached = _MODEL_CACHE.get(resolved)
        if cached is not None:
            return cached

        with _MODEL_LOCK:
            cached = _MODEL_CACHE.get(resolved)
            if cached is not None:
                return cached
            try:
                model = _load_model_from_path(resolved)
                _MODEL_CACHE[resolved] = model
                _MODEL_LOAD_ERRORS.pop(resolved, None)
                return model
            except Exception as exc:
                _MODEL_LOAD_ERRORS[resolved] = str(exc)
                raise

    def warm_up(self) -> bool:
        """Attempt to preload the model at startup; return True if loaded."""
        if not self.is_configured():
            return False
        model_path = self._settings.resolved_cnn_model_path
        if model_path is None or not model_path.is_file():
            logger.warning("Configured model file not found at %s", model_path)
            return False
        try:
            self._get_or_load_model()
            return True
        except Exception as exc:
            logger.warning("Failed to preload classifier model: %s", exc)
            return False

    def get_status(self) -> IntegrationStatus:
        """Report classifier readiness without forcing a heavy model load."""
        if not self.is_configured():
            return IntegrationStatus(
                configured=False,
                status="not_configured",
                message="CNN classification model is disabled or unconfigured.",
            )

        model_path = self._settings.resolved_cnn_model_path
        if model_path is None or not model_path.is_file():
            return IntegrationStatus(
                configured=True,
                status="model_missing",
                message=(
                    f"Configured model file not found at '{self._settings.cnn_model_path}'."
                ),
            )

        resolved = model_path.resolve()
        if resolved in _MODEL_LOAD_ERRORS:
            return IntegrationStatus(
                configured=True,
                status="error",
                message=f"Model failed to load: {_MODEL_LOAD_ERRORS[resolved]}",
            )

        if resolved in _MODEL_CACHE:
            return IntegrationStatus(
                configured=True,
                status="ready",
                message=(
                    f"Pretrained model '{self._settings.cnn_model_id}' is loaded "
                    "and ready for inference."
                ),
            )

        return IntegrationStatus(
            configured=True,
            status="ready",
            message=(
                f"Pretrained model '{self._settings.cnn_model_id}' is available "
                "and will load on first inference."
            ),
        )

    def classify(self, image: ValidatedImage) -> ClassificationResult:
        """Run MobileNetV2 e-waste classification on a validated image."""
        model = self._get_or_load_model()
        batch = preprocess_image_for_mobilenet(image.raw_bytes)

        start = time.perf_counter()
        try:
            raw_output = model(batch, training=False)
            probabilities = np.asarray(raw_output, dtype=np.float64)
        except Exception as exc:
            raise AppError(
                message="Model inference failed while processing the uploaded image.",
                status_code=500,
                error_code="classifier_inference_failed",
                details={"reason": type(exc).__name__},
            ) from exc
        inference_time_ms = round((time.perf_counter() - start) * 1000.0, 2)

        if probabilities.ndim != 2 or probabilities.shape[0] != 1:
            raise AppError(
                message=f"Unexpected model output shape {probabilities.shape}.",
                status_code=500,
                error_code="classifier_invalid_output",
            )

        probs = probabilities[0]
        if probs.shape != (len(CLASS_LABELS),) or not np.all(np.isfinite(probs)):
            raise AppError(
                message="Model returned invalid probability values.",
                status_code=500,
                error_code="classifier_invalid_output",
            )

        # The exported model's final Dense layer already applies softmax.
        # Clip tiny floating-point overshoot and guard against non-normalized outputs.
        probs = np.clip(probs, 0.0, 1.0)
        prob_sum = float(np.sum(probs))
        if prob_sum <= 0.0:
            raise AppError(
                message="Model produced zero probability mass across all classes.",
                status_code=500,
                error_code="classifier_invalid_output",
            )
        if abs(prob_sum - 1.0) > 1e-3:
            probs = probs / prob_sum

        sorted_indices = np.argsort(probs)[::-1]
        top_predictions = [
            PredictionCandidate(
                category=CLASS_LABELS[int(idx)],
                confidence=round(float(probs[int(idx)]), 6),
            )
            for idx in sorted_indices[: min(TOP_K_PREDICTIONS, len(CLASS_LABELS))]
        ]

        best_idx = int(sorted_indices[0])
        best_category = CLASS_LABELS[best_idx]
        best_confidence = round(float(probs[best_idx]), 6)
        threshold = self._settings.cnn_confidence_threshold
        is_confident = best_confidence >= threshold

        if is_confident:
            return ClassificationResult(
                predicted_category=best_category,
                confidence=best_confidence,
                is_confident=True,
                confidence_threshold=threshold,
                model_id=self._settings.cnn_model_id,
                inference_time_ms=inference_time_ms,
                top_predictions=top_predictions,
                uncertainty_notice=None,
                uncertainty_method=None,
            )

        return ClassificationResult(
            predicted_category="unknown",
            confidence=best_confidence,
            is_confident=False,
            confidence_threshold=threshold,
            model_id=self._settings.cnn_model_id,
            inference_time_ms=inference_time_ms,
            top_predictions=top_predictions,
            uncertainty_method="heuristic_confidence_threshold",
            uncertainty_notice=(
                f"Top class confidence ({best_confidence:.1%}) is below the "
                f"configured threshold ({threshold:.1%}). This is a heuristic "
                "confidence-threshold rejection across the 4 supported e-waste "
                "categories (mobile_phone, charger_cable, earphones, circuit_board), "
                "not a validated unknown-object detector."
            ),
        )
