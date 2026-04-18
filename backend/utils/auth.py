from typing import Callable
import re

from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from supabase_client import supabase_admin
from utils.errors import error_payload, status_to_code
from utils.security import hash_personal_access_token

PUBLIC_PATHS = {
    '/health',
    '/docs',
    '/openapi.json',
    '/auth/bootstrap',
}

PAT_PATTERN = re.compile(r'^sc_pat_[A-Za-z0-9_-]{20,}$')


def _auth_error(status_code: int, message: str, code: str | None = None) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content=error_payload(code or status_to_code(status_code), message),
    )


class PersonalTokenMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: Callable):
        if request.url.path in PUBLIC_PATHS or request.url.path.startswith('/server/status'):
            return await call_next(request)

        auth_header = request.headers.get('Authorization', '')
        personal_access_token = request.headers.get('X-Personal-Access-Token', '')

        auth_parts = auth_header.split(' ', 1)
        if len(auth_parts) != 2 or auth_parts[0].lower() != 'bearer' or not auth_parts[1].strip():
            return _auth_error(status.HTTP_401_UNAUTHORIZED, 'Missing or invalid Authorization header')

        if not personal_access_token:
            return _auth_error(status.HTTP_401_UNAUTHORIZED, 'Missing X-Personal-Access-Token header')

        if len(personal_access_token) > 256 or not PAT_PATTERN.match(personal_access_token):
            return _auth_error(status.HTTP_403_FORBIDDEN, 'Invalid personal access token format')

        access_token = auth_parts[1].strip()
        try:
            user_response = supabase_admin.auth.get_user(access_token)
            user = user_response.user
        except Exception:
            return _auth_error(status.HTTP_401_UNAUTHORIZED, 'Invalid Supabase session token')

        if user is None:
            return _auth_error(status.HTTP_401_UNAUTHORIZED, 'Invalid Supabase session token')

        token_hash = hash_personal_access_token(personal_access_token)
        settings_result = (
            supabase_admin.table('user_settings')
            .select('id')
            .eq('user_id', user.id)
            .eq('personal_access_token_hash', token_hash)
            .limit(1)
            .execute()
        )

        if not settings_result.data:
            return _auth_error(status.HTTP_403_FORBIDDEN, 'Invalid personal access token')

        request.state.user_id = user.id
        return await call_next(request)
