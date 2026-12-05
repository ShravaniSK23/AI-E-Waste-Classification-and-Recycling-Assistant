from io import BytesIO

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from app.config import Settings
from app.services import classifier_service
from app.services.classifier_service import (
    CLASS_LABELS,
    ClassifierService,
    clear_model_cache,
    preprocess_image_for_mobilenet,
)
from app.utils.errors import AppError
from app.utils.image_validator import validate_image_bytes
from tests.conftest import make_image_bytes


def test_preprocessing_shape_dtype_and_range() -> None:
    buf = BytesIO()
    Image.new("RGBA", (240, 120), color=(255, 128, 0, 200)).save(buf, format="PNG")
    batch = preprocess_image_for_mobilenet(buf.getvalue())

    assert batch.shape == (1, 96, 96, 3)
    assert batch.dtype == np.float32
    assert float(batch.min()) >= 0.0
    assert float(batch.max()) <= 255.0
    assert float(batch[0, 0, 0, 0]) == 255.0
    assert float(batch[0, 0, 0, 1]) == 128.0


def test_high_and_low_confidence_handling(monkeypatch) -> None:
    settings = Settings(cnn_confidence_threshold=0.70)
    service = ClassifierService(settings)
    raw = make_image_bytes(image_format="JPEG", size=(96, 96))
    validated = validate_image_bytes(raw, "phone.jpg", "image/jpeg", settings)

    # Confident circuit_board prediction (index 3)
    monkeypatch.setattr(
        service,
        "_get_or_load_model",
        lambda: (lambda batch, training=False: np.array([[0.05, 0.05, 0.08, 0.82]])),
    )
    high_res = service.classify(validated)
    assert high_res.is_confident is True
    assert high_res.predicted_category == "circuit_board"
    assert high_res.confidence == 0.82
    assert high_res.uncertainty_notice is None
    assert high_res.uncertainty_method is None
    assert len(high_res.top_predictions) == 3
    assert high_res.top_predictions[0].category == "circuit_board"

    # Low-confidence heuristic rejection (max 0.45 < 0.70)
    monkeypatch.setattr(
        service,
        "_get_or_load_model",
        lambda: (lambda batch, training=False: np.array([[0.45, 0.25, 0.20, 0.10]])),
    )
    low_res = service.classify(validated)
    assert low_res.is_confident is False
    assert low_res.predicted_category == "unknown"
    assert low_res.confidence == 0.45
    assert low_res.uncertainty_method == "heuristic_confidence_threshold"
    assert "heuristic confidence-threshold rejection" in (
        low_res.uncertainty_notice or ""
    )


def test_low_confidence_endpoint_omits_recycling_guidance(
    monkeypatch, client: TestClient
) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "true")
    from app.config import get_settings

    get_settings.cache_clear()
    monkeypatch.setattr(
        classifier_service.ClassifierService,
        "_get_or_load_model",
        lambda self: (
            lambda batch, training=False: np.array([[0.30, 0.25, 0.25, 0.20]])
        ),
    )
    raw = make_image_bytes(image_format="PNG", size=(96, 96))
    response = client.post(
        "/api/classify",
        files={"file": ("uncertain.png", raw, "image/png")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["predicted_category"] == "unknown"
    assert data["is_confident"] is False
    assert data["recycling_guidance"] is None
    assert len(data["top_predictions"]) == 3


def test_invalid_model_output_raises_structured_error(monkeypatch) -> None:
    settings = Settings()
    service = ClassifierService(settings)
    raw = make_image_bytes(image_format="JPEG", size=(96, 96))
    validated = validate_image_bytes(raw, "bad.jpg", "image/jpeg", settings)

    monkeypatch.setattr(
        service,
        "_get_or_load_model",
        lambda: (lambda batch, training=False: np.array([[np.nan, 0.2, 0.3, 0.5]])),
    )
    try:
        service.classify(validated)
        assert False, "Expected AppError on NaN output"
    except AppError as exc:
        assert exc.status_code == 500
        assert exc.error_code == "classifier_invalid_output"


def test_real_mobilenet_model_loads_and_classifies_end_to_end(
    monkeypatch,
    client: TestClient,
) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "true")
    from app.config import get_settings

    get_settings.cache_clear()
    clear_model_cache()
    settings = Settings(classification_mode="cnn", cnn_model_enabled=True)
    model_path = settings.resolved_cnn_model_path
    assert model_path is not None and model_path.is_file()

    raw = make_image_bytes(image_format="JPEG", size=(128, 128), color=(20, 90, 55))
    response = client.post(
        "/api/classify",
        files={"file": ("sample.jpg", raw, "image/jpeg")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["model_id"] == settings.cnn_model_id
    assert data["confidence_threshold"] == settings.cnn_confidence_threshold
    assert 0.0 <= data["confidence"] <= 1.0
    assert data["inference_time_ms"] >= 0.0
    assert len(data["top_predictions"]) == 3
    for cand in data["top_predictions"]:
        assert cand["category"] in CLASS_LABELS
        assert 0.0 <= cand["confidence"] <= 1.0
    if data["is_confident"]:
        assert data["predicted_category"] in CLASS_LABELS
        assert data["recycling_guidance"] is not None
    else:
        assert data["predicted_category"] == "unknown"
        assert data["recycling_guidance"] is None
