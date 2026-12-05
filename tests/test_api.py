from fastapi.testclient import TestClient

from app.config import Settings
from app.utils.errors import ImageValidationError
from app.utils.image_validator import validate_image_bytes
from tests.conftest import make_image_bytes


def test_health_endpoint(monkeypatch, client: TestClient) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "true")
    monkeypatch.setenv("LLM_ENABLED", "false")
    from app.config import get_settings

    get_settings.cache_clear()
    response = client.get("/api/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "ok"
    assert data["classification_mode"] == "cnn"
    assert data["integrations"]["cnn"]["configured"] is True
    assert data["integrations"]["cnn"]["status"] == "ready"
    assert data["integrations"]["llm"]["configured"] is False
    assert data["integrations"]["llm"]["status"] == "not_configured"


def test_cors_allows_vite_frontend_origin(client: TestClient) -> None:
    response = client.options(
        "/api/classify",
        headers={
            "Origin": "http://127.0.0.1:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert response.status_code == 200
    assert (
        response.headers.get("access-control-allow-origin")
        == "http://127.0.0.1:5173"
    )


def test_health_endpoint_when_cnn_disabled(
    monkeypatch, client: TestClient
) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "false")
    from app.config import get_settings

    get_settings.cache_clear()
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["integrations"]["cnn"]["configured"] is False
    assert data["integrations"]["cnn"]["status"] == "not_configured"


def test_valid_image_validation_formats() -> None:
    settings = Settings()
    cases = [
        ("JPEG", "sample.jpg", "image/jpeg"),
        ("PNG", "sample.png", "image/png"),
        ("WEBP", "sample.webp", "image/webp"),
    ]

    for fmt, filename, content_type in cases:
        raw = make_image_bytes(image_format=fmt, size=(64, 48))
        validated = validate_image_bytes(
            data=raw,
            filename=filename,
            content_type=content_type,
            settings=settings,
        )
        assert validated.metadata.format == fmt
        assert validated.metadata.width == 64
        assert validated.metadata.height == 48
        assert validated.metadata.size_bytes == len(raw)


def test_invalid_file_format_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/classify",
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )
    assert response.status_code == 415
    assert response.json()["error"] == "unsupported_file_type"


def test_renamed_non_image_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/classify",
        files={
            "file": ("fake.jpg", b"this is plain text disguised as jpg", "image/jpeg")
        },
    )
    assert response.status_code == 400
    assert response.json()["error"] == "invalid_or_corrupted_image"


def test_unsupported_image_format_gif_rejected(client: TestClient) -> None:
    gif_bytes = make_image_bytes(image_format="GIF", size=(64, 64))
    response = client.post(
        "/api/classify",
        files={"file": ("anim.jpg", gif_bytes, "image/jpeg")},
    )
    assert response.status_code == 415
    assert response.json()["error"] == "unsupported_image_format"


def test_corrupted_image_rejected(client: TestClient) -> None:
    valid_jpeg = make_image_bytes(image_format="JPEG", size=(64, 64))
    truncated_jpeg = valid_jpeg[: len(valid_jpeg) // 3]

    response = client.post(
        "/api/classify",
        files={"file": ("broken.jpg", truncated_jpeg, "image/jpeg")},
    )
    assert response.status_code == 400
    assert response.json()["error"] == "invalid_or_corrupted_image"


def test_empty_upload_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/classify",
        files={"file": ("empty.png", b"", "image/png")},
    )
    assert response.status_code == 400
    assert response.json()["error"] == "empty_file"


def test_invalid_dimensions_and_oversized_rejected() -> None:
    settings = Settings(min_image_dimension=16, max_upload_size_bytes=200)

    tiny_png = make_image_bytes(image_format="PNG", size=(8, 8))
    try:
        validate_image_bytes(tiny_png, "tiny.png", "image/png", settings)
        assert False, "Expected ImageValidationError for tiny image"
    except ImageValidationError as exc:
        assert exc.status_code == 400
        assert exc.error_code == "invalid_image_dimensions"

    large_png = make_image_bytes(image_format="PNG", size=(128, 128))
    try:
        validate_image_bytes(large_png, "large.png", "image/png", settings)
        assert False, "Expected ImageValidationError for oversized file"
    except ImageValidationError as exc:
        assert exc.status_code == 413
        assert exc.error_code == "file_too_large"


def test_classifier_unavailable_when_disabled(
    monkeypatch, client: TestClient
) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "false")
    from app.config import get_settings

    get_settings.cache_clear()
    valid_jpeg = make_image_bytes(image_format="JPEG", size=(64, 64))
    response = client.post(
        "/api/classify",
        files={"file": ("device.jpg", valid_jpeg, "image/jpeg")},
    )
    assert response.status_code == 503
    data = response.json()
    assert data["error"] == "classifier_not_configured"
    assert "not configured" in data["message"].lower()


def test_classifier_missing_model_file(monkeypatch, client: TestClient) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "true")
    monkeypatch.setenv("CNN_MODEL_PATH", "models/does_not_exist.keras")
    from app.config import get_settings

    get_settings.cache_clear()
    valid_jpeg = make_image_bytes(image_format="JPEG", size=(64, 64))
    response = client.post(
        "/api/classify",
        files={"file": ("device.jpg", valid_jpeg, "image/jpeg")},
    )
    assert response.status_code == 503
    data = response.json()
    assert data["error"] == "classifier_model_missing"


def test_recycling_known_and_unknown_categories(client: TestClient) -> None:
    for category in [
        "mobile_phone",
        "battery",
        "charger",
        "cable",
        "charger_cable",
        "earphones",
        "circuit_board",
        "laptop",
        "desktop_computer",
        "keyboard",
        "computer_mouse",
        "printer",
        "television",
        "monitor",
        "camera",
        "audio_video_player",
        "microwave_oven",
        "washing_machine",
        "other_electronic_appliance",
        "unknown_electronic",
        "non_electronic",
    ]:
        known_res = client.get(f"/api/recycling/{category}")
        assert known_res.status_code == 200
        known_data = known_res.json()
        assert known_data["category"] == category
        assert "safety_precautions" in known_data
        assert "disposal_guidance" in known_data
        assert "recycling_recommendation" in known_data

    # Alias checks
    for alias, expected in [
        ("smartphone", "mobile_phone"),
        ("tv", "television"),
        ("mouse", "computer_mouse"),
        ("microwave", "microwave_oven"),
        ("power_bank", "battery"),
    ]:
        alias_res = client.get(f"/api/recycling/{alias}")
        assert alias_res.status_code == 200
        assert alias_res.json()["category"] == expected

    unknown_res = client.get("/api/recycling/nonexistent_category_xyz")
    assert unknown_res.status_code == 404
    unknown_data = unknown_res.json()
    assert unknown_data["error"] == "category_not_found"
    assert "available_categories" in unknown_data["details"]


def test_llm_assistant_unavailable_response(
    monkeypatch, client: TestClient
) -> None:
    monkeypatch.setenv("LLM_ENABLED", "false")
    from app.config import get_settings

    get_settings.cache_clear()
    response = client.post(
        "/api/assistant",
        json={
            "question": "How should I dispose of a damaged battery?",
            "predicted_category": "battery",
            "recycling_context": "Sample context",
        },
    )
    assert response.status_code == 503
    data = response.json()
    assert data["error"] == "llm_not_configured"
