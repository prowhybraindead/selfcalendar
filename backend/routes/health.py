from fastapi import APIRouter

from config import get_settings
from schemas.status import HealthResponse

router = APIRouter(prefix='/health', tags=['health'])


@router.get('', response_model=HealthResponse)
def health_check() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status='ok',
        service=settings.app_name,
        version=settings.app_version,
    )
