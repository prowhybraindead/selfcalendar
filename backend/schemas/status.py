from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class ServerStatusResponse(BaseModel):
    status: str
    environment: str
    region: str
