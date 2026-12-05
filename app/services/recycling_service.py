import json
from pathlib import Path
from typing import Any

from app.config import Settings
from app.schemas.recycling import RecyclingGuidanceResponse
from app.utils.errors import AppError, CategoryNotFoundError

DEFAULT_DISCLAIMER = (
    "Curated guidance aligned with CPCB E-Waste (Management) Rules (India). "
    "Verify authorized drop-off points and local municipal rules before disposal."
)

# Maps synonyms, legacy labels, and model outputs to canonical KB category keys.
CATEGORY_ALIASES: dict[str, str] = {
    "smartphone": "mobile_phone",
    "phone": "mobile_phone",
    "mobile": "mobile_phone",
    "mobile_phones": "mobile_phone",
    "cell_phone": "mobile_phone",
    "cellphone": "mobile_phone",
    "feature_phone": "mobile_phone",
    "batteries": "battery",
    "lithium_battery": "battery",
    "li_ion_battery": "battery",
    "power_bank": "battery",
    "powerbank": "battery",
    "laptop_battery": "battery",
    "chargers": "charger",
    "power_adapter": "charger",
    "adapter": "charger",
    "wall_charger": "charger",
    "laptop_charger": "charger",
    "power_brick": "charger",
    "cables": "cable",
    "usb_cable": "cable",
    "power_cord": "cable",
    "wire": "cable",
    "wires": "cable",
    "cable_and_charger": "charger_cable",
    "earphone": "earphones",
    "earbuds": "earphones",
    "headphone": "earphones",
    "headphones": "earphones",
    "headset": "earphones",
    "pcb": "circuit_board",
    "circuit_boards": "circuit_board",
    "printed_circuit_board": "circuit_board",
    "motherboard": "circuit_board",
    "logic_board": "circuit_board",
    "laptops": "laptop",
    "notebook": "laptop",
    "ultrabook": "laptop",
    "chromebook": "laptop",
    "desktop": "desktop_computer",
    "desktop_computers": "desktop_computer",
    "pc": "desktop_computer",
    "computer_tower": "desktop_computer",
    "cpu_tower": "desktop_computer",
    "keyboards": "keyboard",
    "mouse": "computer_mouse",
    "mice": "computer_mouse",
    "computer_mice": "computer_mouse",
    "printers": "printer",
    "scanner": "printer",
    "tv": "television",
    "televisions": "television",
    "crt_tv": "television",
    "led_tv": "television",
    "lcd_tv": "television",
    "monitors": "monitor",
    "display": "monitor",
    "computer_monitor": "monitor",
    "cameras": "camera",
    "dslr": "camera",
    "webcam": "camera",
    "audio_player": "audio_video_player",
    "video_player": "audio_video_player",
    "speaker": "audio_video_player",
    "speakers": "audio_video_player",
    "dvd_player": "audio_video_player",
    "set_top_box": "audio_video_player",
    "microwave": "microwave_oven",
    "microwave_ovens": "microwave_oven",
    "washing_machines": "washing_machine",
    "washer": "washing_machine",
    "other_appliance": "other_electronic_appliance",
    "other_electronics": "other_electronic_appliance",
    "electronic_appliance": "other_electronic_appliance",
    "router": "other_electronic_appliance",
    "smartwatch": "other_electronic_appliance",
    "unknown": "unknown_electronic",
    "unknown_object": "unknown_electronic",
    "non_ewaste": "non_electronic",
    "not_electronic": "non_electronic",
}


def normalize_category_key(category: str) -> str:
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
                entries[normalize_category_key(raw_name)] = item
        return disclaimer, entries

    def list_categories(self) -> list[str]:
        """Return all available canonical category keys from the JSON knowledge base."""
        _, entries = self._load_data()
        return [str(item["category"]) for item in entries.values()]

    def resolve_category(self, category: str) -> str | None:
        """Resolve an input category or alias to a canonical KB key, or None."""
        normalized = normalize_category_key(category)
        if not normalized:
            return None
        _, entries = self._load_data()
        if normalized in entries:
            return normalized
        alias_target = CATEGORY_ALIASES.get(normalized)
        if alias_target and alias_target in entries:
            return alias_target
        return None

    def get_guidance(self, category: str) -> RecyclingGuidanceResponse:
        """Retrieve recycling guidance for a category, or raise 404 if unknown."""
        normalized = normalize_category_key(category)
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
        raw_materials = entry.get("recoverable_materials")
        materials = (
            [str(m) for m in raw_materials if str(m).strip()]
            if isinstance(raw_materials, list)
            else []
        )

        return RecyclingGuidanceResponse(
            category=str(entry["category"]),
            description=str(entry["description"]),
            recyclability=(
                str(entry["recyclability"])
                if entry.get("recyclability") is not None
                else None
            ),
            recoverable_materials=materials,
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
            repair_and_refurbishment=(
                str(entry["repair_and_refurbishment"])
                if entry.get("repair_and_refurbishment") is not None
                else None
            ),
            is_illustrative=bool(entry.get("is_illustrative", True)),
            disclaimer=disclaimer,
        )
