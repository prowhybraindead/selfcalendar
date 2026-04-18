import hashlib
import secrets


def hash_personal_access_token(token: str) -> str:
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def generate_personal_access_token(prefix: str = 'sc_pat') -> str:
    random_part = secrets.token_urlsafe(32)
    return f"{prefix}_{random_part}"
