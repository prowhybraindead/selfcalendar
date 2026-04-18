from fastapi import APIRouter, Header, status
from pydantic import BaseModel

from supabase_client import supabase_admin
from utils.errors import raise_api_error
from utils.security import generate_personal_access_token, hash_personal_access_token

router = APIRouter(prefix='/auth', tags=['auth'])


class AuthBootstrapResponse(BaseModel):
    personal_access_token: str


@router.post('/bootstrap', response_model=AuthBootstrapResponse)
def bootstrap_auth(authorization: str | None = Header(default=None)) -> AuthBootstrapResponse:
    if not authorization or not authorization.lower().startswith('bearer '):
        raise_api_error(status.HTTP_401_UNAUTHORIZED, 'Missing bearer token')

    access_token = authorization.split(' ', 1)[1].strip()
    user = supabase_admin.auth.get_user(access_token).user

    if user is None:
        raise_api_error(status.HTTP_401_UNAUTHORIZED, 'Invalid bearer token')

    # PAT is generated server-side and only hash is stored to reduce token exposure risk.
    personal_access_token = generate_personal_access_token()
    token_hash = hash_personal_access_token(personal_access_token)

    current = (
        supabase_admin.table('user_settings')
        .select('id')
        .eq('user_id', user.id)
        .limit(1)
        .execute()
    )

    if current.data:
        supabase_admin.table('user_settings').update({'personal_access_token_hash': token_hash}).eq(
            'user_id', user.id
        ).execute()
    else:
        supabase_admin.table('user_settings').insert(
            {
                'user_id': user.id,
                'default_currency': 'VND',
                'enabled_currencies': ['VND', 'USD', 'EUR'],
                'notification_preferences': {},
                'appearance': {},
                'personal_access_token_hash': token_hash,
            }
        ).execute()

    return AuthBootstrapResponse(personal_access_token=personal_access_token)
