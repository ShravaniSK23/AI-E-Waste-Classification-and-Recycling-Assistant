import json
from pathlib import Path
from typing import Any

from app.config import Settings
from app.schemas.recycling import RecyclingGuidanceResponse
from app.utils.errors import AppError, CategoryNotFoundError

DEFAULT_DISCLAIMER = (
    "General e-waste guidance only. Verify all recycling, disposal, and "
    "hazardous-waste instructions against local municipal regulations."
)

# Maps legacy or synonym category names to canonical knowledge base keys.
CATEGORY_ALIASES: dict[str, str] = {
    "smartphone": "mobile_phone",
    "phone": "mobile_phone",
    "mobile": "mobile_phone",
    "cell_phone": "mobile_phone",
    "cable_and_charger": "charger_cable",
    "charger": "charger_cable",
    "cable": "charger_cable",
    "power_adapter": "charger_cable",
    "usb_cable": "charger_cable",
    "earbuds": "earphones",
    "headphones": "earphones",
    "headset": "earphones",
    "pcb": "circuit_board",
    "printed_circuit_board": "circuit_board",
}


def _normalize_category(category: str) -> str:
    return category.strip().lower().replace("-", "_").replace(" ", "_")


class RecyclingService:
    """Service for retrieving e-waste recycling guidance from JSON storage."""

    def __init__(self, settings: Settings) -> None:
        self._data_path: Path = settings.recycling_data_path

    def _load_data(self) -> tuple[str, dict[str, dict[str, Any]]]:
        if not self._data_path.exists():
            raise AppError(
                message="Recycling knowledge base file could not be found.",
                status_code=500,
                error_code="recycling_data_unavailable",
            )

        try:
            with self._data_path.open("r", encoding="utf-8") as f:
                payload = json.load(f)
        except (OSError, json.JSONDecodeError) as exc:
            raise AppError(
                message="Recycling knowledge base could not be read.",
                status_code=500,
                error_code="recycling_data_corrupted",
            ) from exc

        meta = payload.get("_meta", {})
        disclaimer = str(meta.get("note") or DEFAULT_DISCLAIMER)
        entries: dict[str, dict[str, Any]] = {}
        for item in payload.get("categories", []):
            raw_name = str(item.get("category", "")).strip()
            if raw_name:
                entries[_normalize_category(raw_name)] = item
        return disclaimer, entries

    def list_categories(self) -> list[str]:
        """Return all available category keys from the JSON knowledge base."""
        _, entries = self._load_data()
        return [str(item["category"]) for item in entries.values()]

    def get_guidance(self, category: str) -> RecyclingGuidanceResponse:
        """Retrieve recycling guidance for a category, or raise 404 if unknown."""
        normalized = _normalize_category(category)
        disclaimer, entries = self._load_data()

        if normalized not in entries and normalized in CATEGORY_ALIASES:
            normalized = CATEGORY_ALIASES[normalized]

        if not normalized or normalized not in entries:
            available = [str(item["category"]) for item in entries.values()]
            raise CategoryNotFoundError(
                category=category,
                available_categories=available,
            )

        entry = entries[normalized]
        return RecyclingGuidanceResponse(
            category=str(entry["category"]),
            description=str(entry["description"]),
            recyclability=(
                str(entry["recyclability"])
                if entry.get("recyclability") is not None
                else None
            ),
            recycling_recommendation=str(entry["recycling_recommendation"]),
            disposal_guidance=str(entry["disposal_guidance"]),
            safety_precautions=str(entry["safety_precautions"]),
            hazardous_materials=(
                str(entry["hazardous_materials"])
                if entry.get("hazardous_materials") is not None
                else None
            ),
            environmental_impact=(
                str(entry["environmental_impact"])
                if entry.get("environmental_impact") is not None
                else None
            ),
            is_illustrative=bool(entry.get("is_illustrative", True)),
            disclaimer=disclaimer,
        )
