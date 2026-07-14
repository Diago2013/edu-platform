from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1 import auth, users, courses, teacher, admin, assignments, exams, discussions, orders, notifications
from app.models.notification import Notification

# 创建数据库表
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(courses.router, prefix="/api/v1")
app.include_router(teacher.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(assignments.router, prefix="/api/v1")
app.include_router(exams.router, prefix="/api/v1")
app.include_router(discussions.router, prefix="/api/v1")
app.include_router(orders.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}
