"""Optional Weather Provider interface with honest seasonal fallback (zero fabricated forecasts)."""

from app.models.agriculture_models import WeatherAdvisoryResponse
from app.utils.config import get_settings

SEASONAL_PRECAUTIONS: list[dict] = [
    {
        "season": "Kharif (Monsoon Cropping)",
        "precautions": [
            "Maintain field drainage channels and bund outlets to prevent root waterlogging during heavy rains.",
            "Avoid spraying operations during windy or rainy periods; check local IMD advisories before sowing.",
            "Adopt raised-bed / ridge-and-furrow sowing in moisture-sensitive crops such as maize and cotton.",
        ],
    },
    {
        "season": "Rabi (Winter Cropping)",
        "precautions": [
            "Conserve residual soil moisture using timely sowing and mulching practices.",
            "Schedule light protective irrigation during frost risk nights or critical stages (e.g., Wheat CRI).",
        ],
    },
    {
        "season": "Zaid / Dry Spell Management",
        "precautions": [
            "Irrigate during cool early morning or late evening hours to reduce evaporation loss.",
            "Use drip or sprinkler micro-irrigation (eligible under PMKSY assistance) and organic mulch around crop bases.",
            "Monitor pest pressure closely as dry heat increases sucking-pest/mite activity.",
        ],
    },
]


class WeatherService:
    """Clean interface for a future live weather provider without fabricating meteorological data."""

    def get_weather_advisory(
        self,
        state: str | None = None,
        district: str | None = None,
    ) -> WeatherAdvisoryResponse:
        settings = get_settings()
        location_label = ", ".join(p for p in [district, state] if p and p.strip()) or None

        # Only report live weather if a verified provider API key & integration exist
        if not settings.weather_api_key.strip():
            return WeatherAdvisoryResponse(
                available=False,
                provider=None,
                location_label=location_label,
                last_updated=None,
                current_weather=None,
                forecast=None,
                message=(
                    "Live weather provider is not configured (WEATHER_API_KEY is unset). "
                    "No temperature, rainfall, or humidity readings are estimated or fabricated. "
                    "Consult India Meteorological Department (IMD / Mausam) or Meghdoot for live local weather, "
                    "and review the general seasonal precautions below."
                ),
                seasonal_precautions=SEASONAL_PRECAUTIONS,
            )

        # Clean placeholder hook for future external provider client
        return WeatherAdvisoryResponse(
            available=False,
            provider="Unimplemented Live Client",
            location_label=location_label,
            last_updated=None,
            current_weather=None,
            forecast=None,
            message=(
                "Live weather provider integration is not active in this deployment. "
                "Showing general seasonal farming precautions instead."
            ),
            seasonal_precautions=SEASONAL_PRECAUTIONS,
        )


weather_service = WeatherService()
