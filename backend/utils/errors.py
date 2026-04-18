from fastapi import HTTPException, status


def error_payload(code: str, message: str) -> dict:
    return {
        'success': False,
        'error': {
            'code': code,
            'message': message,
        },
    }


def status_to_code(status_code: int) -> str:
    mapping = {
        status.HTTP_400_BAD_REQUEST: 'BAD_REQUEST',
        status.HTTP_401_UNAUTHORIZED: 'UNAUTHORIZED',
        status.HTTP_403_FORBIDDEN: 'FORBIDDEN',
        status.HTTP_404_NOT_FOUND: 'NOT_FOUND',
        status.HTTP_409_CONFLICT: 'CONFLICT',
        status.HTTP_422_UNPROCESSABLE_ENTITY: 'VALIDATION_ERROR',
        status.HTTP_429_TOO_MANY_REQUESTS: 'RATE_LIMITED',
        status.HTTP_500_INTERNAL_SERVER_ERROR: 'INTERNAL_ERROR',
    }
    return mapping.get(status_code, 'UNKNOWN_ERROR')


def raise_api_error(status_code: int, message: str, code: str | None = None) -> None:
    raise HTTPException(
        status_code=status_code,
        detail={
            'code': code or status_to_code(status_code),
            'message': message,
        },
    )
