from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.api.deps import get_db, get_current_user, require_role
from app.models.user import User
from app.models.course import Course

router = APIRouter(prefix="/teacher", tags=["教师面板"])


@router.get("/courses")
def teacher_courses(
    current_user: User = Depends(require_role("teacher")),
    db: Session = Depends(get_db),
):
    courses = (
        db.query(Course)
        .filter(Course.teacher_id == current_user.id)
        .order_by(Course.updated_at.desc())
        .all()
    )
    return [
        {
            "id": str(c.id),
            "title": c.title,
            "status": c.status,
            "total_students": c.total_students,
            "total_lessons": c.total_lessons,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in courses
    ]


@router.get("/stats")
def teacher_stats(
    current_user: User = Depends(require_role("teacher")),
    db: Session = Depends(get_db),
):
    courses = db.query(Course).filter(Course.teacher_id == current_user.id).all()
    total_courses = len(courses)
    total_students = sum(c.total_students or 0 for c in courses)
    published = sum(1 for c in courses if c.status == "published")

    return {
        "total_courses": total_courses,
        "total_students": total_students,
        "published_courses": published,
        "draft_courses": total_courses - published,
    }
