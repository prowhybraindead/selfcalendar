from fastapi import APIRouter

from config import get_settings
from schemas.status import ServerStatusResponse

router = APIRouter(prefix='/server', tags=['server'])


@router.get('/status', response_model=ServerStatusResponse)
def server_status() -> ServerStatusResponse:
    settings = get_settings()
    return ServerStatusResponse(
        status='online',
        environment=settings.app_env,
        region=settings.server_region_label,
    )
