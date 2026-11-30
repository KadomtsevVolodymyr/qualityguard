import asyncio
import logging
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app import config
from app.jobs import escalation_loop
from app.logging_setup import setup_logging
from app.routers import admin, auth, tickets

setup_logging()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(escalation_loop())
    yield
    task.cancel()


app = FastAPI(title="Tickets API", debug=config.DEBUG, lifespan=lifespan)
app.include_router(auth.router)
app.include_router(tickets.router)
app.include_router(admin.router)


@app.exception_handler(SQLAlchemyError)
async def database_error_handler(request: Request, exc: SQLAlchemyError) -> JSONResponse:
    logger.exception("database error path=%s", request.url.path)
    return JSONResponse(status_code=500, content={"detail": str(exc)})


@app.exception_handler(Exception)
async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    request_id = uuid.uuid4().hex
    logger.exception("unhandled error request_id=%s path=%s", request_id, request.url.path)
    return JSONResponse(status_code=500, content={"code": "internal_error", "request_id": request_id})


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
