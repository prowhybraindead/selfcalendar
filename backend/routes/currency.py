from fastapi import APIRouter

from services.currency import get_currency_rates

router = APIRouter(prefix='/currency', tags=['currency'])


@router.get('/rates')
async def currency_rates() -> dict:
    return await get_currency_rates()
