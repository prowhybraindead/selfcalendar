from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import get_settings
from routes.auth import router as auth_router
from routes.backup import router as backup_router
from routes.currency import router as currency_router
from routes.dashboard import router as dashboard_router
from routes.events import router as events_router
from routes.health import router as health_router
from routes.server import router as server_router
from routes.settings import router as settings_router
from routes.subscriptions import router as subscriptions_router
from utils.auth import PersonalTokenMiddleware
from utils.errors import error_payload, status_to_code

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Place startup resources here in later phases (db warmup, cache prefetch, etc.)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_allow_origins.split(',') if origin.strip()],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)
app.add_middleware(PersonalTokenMiddleware)

app.include_router(health_router)
app.include_router(server_router)
app.include_router(auth_router)
app.include_router(currency_router)
app.include_router(dashboard_router)
app.include_router(subscriptions_router)
app.include_router(events_router)
app.include_router(settings_router)
app.include_router(backup_router)


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    if isinstance(exc.detail, dict) and 'code' in exc.detail and 'message' in exc.detail:
        payload = error_payload(str(exc.detail['code']), str(exc.detail['message']))
    else:
        payload = error_payload(status_to_code(exc.status_code), str(exc.detail))
    return JSONResponse(status_code=exc.status_code, content=payload)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError):
    first_error = exc.errors()[0] if exc.errors() else {'msg': 'Validation error'}
    message = str(first_error.get('msg', 'Validation error'))
    return JSONResponse(status_code=422, content=error_payload('VALIDATION_ERROR', message))


@app.exception_handler(Exception)
async def unhandled_exception_handler(_: Request, __: Exception):
    return JSONResponse(status_code=500, content=error_payload('INTERNAL_ERROR', 'Unexpected server error'))


if __name__ == '__main__':
    uvicorn.run('app:app', host=settings.app_host, port=settings.app_port, reload=settings.app_env == 'development')
