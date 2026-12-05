import json
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.config import get_settings
from app.services.classifier_service import ClassifierService
from app.services.llm_service import LLMService
from app.services.vision_classifier_service import (
    VisionClassifierService,
    VisionStructuredOutput,
)
from tests.conftest import make_image_bytes


class _FakeAPIError(Exception):
    def __init__(self, code: int, status: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.status = status
        self.message = message


def _configure_gemini_env(monkeypatch, *, mode: str = "vision") -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", mode)
    monkeypatch.setenv("LLM_ENABLED", "true")
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.setenv("LLM_MODEL_NAME", "gemini-3.6-flash")
    monkeypatch.setenv("LLM_API_KEY", "test-fake-key-12345")
    monkeypatch.setenv("VISION_MODEL_NAME", "")
    get_settings.cache_clear()


def test_gemini_assistant_success_with_kb_grounding_and_history(
    monkeypatch, client: TestClient
) -> None:
    _configure_gemini_env(monkeypatch)
    captured = {}

    class _FakeModels:
        def generate_content(self, *, model, contents, config):
            captured["model"] = model
            captured["contents"] = contents
            captured["config"] = config
            return SimpleNamespace(
                text="Do not puncture swollen cells; drop off at a CPCB-authorized collection centre."
            )

    monkeypatch.setattr(
        LLMService, "_create_client", lambda self: SimpleNamespace(models=_FakeModels())
    )

    response = client.post(
        "/api/assistant",
        json={
            "question": "What about the SIM card next?",
            "predicted_category": "smartphone",
            "recycling_context": {
                "identified_object": "Smartphone",
                "visible_condition": "Cracked screen",
                "is_confident": True,
            },
            "conversation_history": [
                {"role": "user", "content": "Give me battery precautions."},
                {"role": "assistant", "content": "Never pry out swollen lithium cells."},
            ],
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["provider"] == "gemini"
    assert data["model"] == "gemini-3.6-flash"
    assert data["predicted_category"] == "mobile_phone"
    assert "CPCB" in data["answer"]
    assert "mobile_phone" in data["note"]

    # Verify history + KB grounding were sent
    assert len(captured["contents"]) == 3
    assert captured["contents"][0].role == "user"
    assert captured["contents"][1].role == "model"
    last_prompt = captured["contents"][2].parts[0].text
    assert "Authoritative Backend Recycling Knowledge Base" in last_prompt
    assert "Cracked screen" in last_prompt
    assert "not the original uploaded image" in captured["config"].system_instruction.lower() or "not the original uploaded image bytes" in captured["config"].system_instruction.lower()


def test_gemini_assistant_missing_credentials_and_errors(
    monkeypatch, client: TestClient
) -> None:
    monkeypatch.setenv("LLM_ENABLED", "true")
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.setenv("LLM_MODEL_NAME", "gemini-3.6-flash")
    monkeypatch.setenv("LLM_API_KEY", "")
    get_settings.cache_clear()

    res_missing = client.post("/api/assistant", json={"question": "How to recycle?"})
    assert res_missing.status_code == 503
    assert res_missing.json()["error"] == "llm_not_configured"

    _configure_gemini_env(monkeypatch)

    error_cases = [
        (_FakeAPIError(401, "UNAUTHENTICATED", "API key not valid"), 502, "llm_auth_error"),
        (_FakeAPIError(404, "NOT_FOUND", "Model not found"), 502, "llm_invalid_model"),
        (_FakeAPIError(429, "RESOURCE_EXHAUSTED", "Quota exceeded"), 429, "llm_rate_limited"),
        (TimeoutError("Request timed out"), 504, "llm_timeout"),
    ]
    for exc, expected_status, expected_code in error_cases:
        class _FailModels:
            def __init__(self, e):
                self._e = e
            def generate_content(self, **kwargs):
                raise self._e

        monkeypatch.setattr(
            LLMService,
            "_create_client",
            lambda self, e=exc: SimpleNamespace(models=_FailModels(e)),
        )
        r = client.post("/api/assistant", json={"question": "Battery safety?"})
        assert r.status_code == expected_status
        assert r.json()["error"] == expected_code

    # Empty response -> 502 llm_malformed_response
    monkeypatch.setattr(
        LLMService,
        "_create_client",
        lambda self: SimpleNamespace(
            models=SimpleNamespace(generate_content=lambda **kw: SimpleNamespace(text="   "))
        ),
    )
    r_empty = client.post("/api/assistant", json={"question": "Battery safety?"})
    assert r_empty.status_code == 502
    assert r_empty.json()["error"] == "llm_malformed_response"


def test_vision_classification_success_and_nullable_confidence(
    monkeypatch, client: TestClient
) -> None:
    _configure_gemini_env(monkeypatch, mode="vision")

    parsed_payload = VisionStructuredOutput(
        identified_object="Dell Laptop",
        canonical_category="laptop",
        is_electronic=True,
        appears_discarded_or_damaged="no",
        visible_condition="Intact clamshell laptop on desk",
        alternative_identification=None,
        potential_hazardous_components=["Lithium-ion battery", "Lead solder"],
        identification_explanation="Visible hinged notebook chassis with keyboard and display.",
        is_uncertain=False,
        uncertainty_reason=None,
    )

    monkeypatch.setattr(
        VisionClassifierService,
        "_create_client",
        lambda self: SimpleNamespace(
            models=SimpleNamespace(
                generate_content=lambda **kw: SimpleNamespace(parsed=parsed_payload, text="")
            )
        ),
    )

    raw = make_image_bytes("JPEG", (128, 128))
    res = client.post("/api/classify", files={"file": ("laptop.jpg", raw, "image/jpeg")})
    assert res.status_code == 200
    data = res.json()
    assert data["classification_mode"] == "vision"
    assert data["predicted_category"] == "laptop"
    assert data["identified_object"] == "Dell Laptop"
    assert data["confidence"] is None
    assert data["confidence_threshold"] is None
    assert data["top_predictions"] == []
    assert data["is_confident"] is True
    assert data["is_electronic"] is True
    assert data["appears_discarded_or_damaged"] == "no"
    assert data["recycling_guidance"]["category"] == "laptop"
    assert "Cobalt" in data["recycling_guidance"]["recoverable_materials"]


def test_vision_text_json_fallback_unknown_and_non_electronic(
    monkeypatch, client: TestClient
) -> None:
    _configure_gemini_env(monkeypatch, mode="vision")

    # 1. JSON text fallback + unknown_electronic
    unknown_json = json.dumps(
        {
            "identified_object": "Blurry electronic module",
            "canonical_category": "unknown_electronic",
            "is_electronic": True,
            "appears_discarded_or_damaged": "unclear",
            "visible_condition": "Out-of-focus metallic casing",
            "alternative_identification": "External hard drive or power bank",
            "potential_hazardous_components": ["Possible internal battery"],
            "identification_explanation": "Image is too blurry to confirm device type.",
            "is_uncertain": True,
            "uncertainty_reason": "Motion blur obscures ports and markings.",
        }
    )
    monkeypatch.setattr(
        VisionClassifierService,
        "_create_client",
        lambda self: SimpleNamespace(
            models=SimpleNamespace(
                generate_content=lambda **kw: SimpleNamespace(parsed=None, text=unknown_json)
            )
        ),
    )
    raw = make_image_bytes("PNG", (96, 96))
    r_unk = client.post("/api/classify", files={"file": ("blurry.png", raw, "image/png")})
    assert r_unk.status_code == 200
    d_unk = r_unk.json()
    assert d_unk["predicted_category"] == "unknown_electronic"
    assert d_unk["is_confident"] is False
    assert d_unk["uncertainty_method"] == "vision_structured_uncertainty"
    assert "Motion blur" in d_unk["uncertainty_notice"]

    # 2. Non-electronic object -> no e-waste recycling guidance returned
    non_elec = VisionStructuredOutput(
        identified_object="Ceramic Coffee Mug",
        canonical_category="non_electronic",
        is_electronic=False,
        appears_discarded_or_damaged="no",
        visible_condition="Intact ceramic mug",
        alternative_identification=None,
        potential_hazardous_components=[],
        identification_explanation="Ceramic drinkware with no electrical components.",
        is_uncertain=False,
        uncertainty_reason=None,
    )
    monkeypatch.setattr(
        VisionClassifierService,
        "_create_client",
        lambda self: SimpleNamespace(
            models=SimpleNamespace(
                generate_content=lambda **kw: SimpleNamespace(parsed=non_elec, text="")
            )
        ),
    )
    r_non = client.post("/api/classify", files={"file": ("mug.png", raw, "image/png")})
    assert r_non.status_code == 200
    d_non = r_non.json()
    assert d_non["predicted_category"] == "non_electronic"
    assert d_non["is_electronic"] is False
    assert d_non["recycling_guidance"] is None


def test_vision_failure_never_falls_back_to_cnn_or_mock(
    monkeypatch, client: TestClient
) -> None:
    _configure_gemini_env(monkeypatch, mode="vision")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "true")
    get_settings.cache_clear()

    cnn_called = False

    def _forbid_cnn(self, image):
        nonlocal cnn_called
        cnn_called = True
        raise AssertionError("CNN must not be called as fallback in vision mode")

    monkeypatch.setattr(ClassifierService, "classify", _forbid_cnn)
    monkeypatch.setattr(
        VisionClassifierService,
        "_create_client",
        lambda self: SimpleNamespace(
            models=SimpleNamespace(
                generate_content=lambda **kw: (_ for _ in ()).throw(
                    _FakeAPIError(429, "RESOURCE_EXHAUSTED", "Quota exceeded")
                )
            )
        ),
    )

    raw = make_image_bytes("JPEG", (96, 96))
    r = client.post("/api/classify", files={"file": ("phone.jpg", raw, "image/jpeg")})
    assert r.status_code == 429
    assert r.json()["error"] == "vision_rate_limited"
    assert cnn_called is False

    # Invalid structured payload -> 502 vision_malformed_response
    monkeypatch.setattr(
        VisionClassifierService,
        "_create_client",
        lambda self: SimpleNamespace(
            models=SimpleNamespace(
                generate_content=lambda **kw: SimpleNamespace(parsed=None, text="not-json")
            )
        ),
    )
    r_bad = client.post("/api/classify", files={"file": ("phone.jpg", raw, "image/jpeg")})
    assert r_bad.status_code == 502
    assert r_bad.json()["error"] == "vision_malformed_response"


def test_experimental_cnn_mode_still_works(monkeypatch, client: TestClient) -> None:
    monkeypatch.setenv("CLASSIFICATION_MODE", "cnn")
    monkeypatch.setenv("CNN_MODEL_ENABLED", "true")
    get_settings.cache_clear()

    raw = make_image_bytes("JPEG", (128, 128), color=(30, 90, 60))
    res = client.post("/api/classify", files={"file": ("sample.jpg", raw, "image/jpeg")})
    assert res.status_code == 200
    data = res.json()
    assert data["classification_mode"] == "cnn"
    assert isinstance(data["confidence"], float)
    assert len(data["top_predictions"]) == 3

