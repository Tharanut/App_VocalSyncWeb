from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, meetings, search, users, departments
from app.routers import settings as settings_router

app = FastAPI(title="VocalSync API", version="1.0.0", docs_url="/api/docs", redoc_url=None)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,           prefix="/api/v1/auth",        tags=["auth"])
app.include_router(meetings.router,       prefix="/api/v1/meetings",    tags=["meetings"])
app.include_router(search.router,         prefix="/api/v1/search",      tags=["search"])
app.include_router(users.router,          prefix="/api/v1/users",       tags=["users"])
app.include_router(departments.router,    prefix="/api/v1/departments", tags=["departments"])
app.include_router(settings_router.router, prefix="/api/v1/settings",  tags=["settings"])


@app.get("/api/health")
async def health():
    return {"status": "ok"}
