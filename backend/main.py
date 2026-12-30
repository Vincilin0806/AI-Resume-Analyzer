from contextlib import asynccontextmanager
from collections.abc import AsyncIterator
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.auth import auth_router, users_router
from backend.api.resume_builder import router as resume_builder_router
from backend.api.resumes import router as resumes_router
from backend.database import check_database_connection, initialize_database


frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    initialize_database()
    yield


app = FastAPI(
    title="AI Resume Analyzer and Builder API",
    description="Backend APIs for resume analysis and resume creation.",
    version="0.1.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(resumes_router)
app.include_router(resume_builder_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    check_database_connection()
    return {"status": "ok", "database": "connected"}
