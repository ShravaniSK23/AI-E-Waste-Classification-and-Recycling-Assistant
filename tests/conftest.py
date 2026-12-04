import sys
from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import get_settings  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    """Provide a FastAPI TestClient with a clean settings cache."""
    get_settings.cache_clear()
    app = create_app()
    return TestClient(app)


def make_image_bytes(
    image_format: str = "JPEG",
    size: tuple[int, int] = (64, 64),
    color: tuple[int, int, int] = (40, 120, 200),
) -> bytes:
    """Create valid in-memory image bytes without external files."""
    buffer = BytesIO()
    img = Image.new("RGB", size, color=color)
    img.save(buffer, format=image_format)
    return buffer.getvalue()

