from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional

from app.api.deps import get_db, get_current_user, require_role
from app.models.user import User
from app.models.course import Course, Chapter, Lesson, LearningRecord, UserCourse
from app.schemas.course import (
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    ChapterCreate, ChapterUpdate, ChapterResponse,
    LessonCreate, LessonUpdate, LessonResponse,
    LearningProgressUpdate, LearningRecordResponse,
)

router = APIRouter(prefix="/courses", tags=["课程"])


def _course_to_list(course: Course) -> dict:
    return {
        "id": str(course.id),
        "title": course.title,
        "description": course.description[:200] if course.description else None,
        "cover_url": course.cover_url,
        "teacher_name": course.teacher.nickname if course.teacher else None,
        "price": course.price,
        "is_free": course.is_free,
        "status": course.status,
        "total_students": course.total_students,
        "total_lessons": course.total_lessons,
        "created_at": course.created_at.isoformat() if course.created_at else None,
    }


def _course_to_detail(course: Course) -> dict:
    chapters = []
    for ch in course.chapters:
        chapters.append({
            "id": str(ch.id),
            "course_id": str(ch.course_id),
            "title": ch.title,
            "sort_order": ch.sort_order,
            "lessons": [
                {
                    "id": str(l.id),
                    "chapter_id": str(l.chapter_id),
                    "title": l.title,
                    "video_url": l.video_url,
                    "video_duration": l.video_duration,
                    "content": l.content,
                    "sort_order": l.sort_order,
                    "is_free": l.is_free,
                    "created_at": l.created_at.isoformat() if l.created_at else None,
                }
                for l in ch.lessons
            ],
        })

    return {
        "id": str(course.id),
        "title": course.title,
        "description": course.description,
        "cover_url": course.cover_url,
        "teacher_id": str(course.teacher_id),
        "teacher_name": course.teacher.nickname if course.teacher else None,
        "category_id": str(course.category_id) if course.category_id else None,
        "price": course.price,
        "is_free": course.is_free,
        "status": course.status,
        "total_students": course.total_students,
        "total_lessons": course.total_lessons,
        "published_at": course.published_at.isoformat() if course.published_at else None,
        "created_at": course.created_at.isoformat() if course.created_at else None,
        "chapters": chapters,
    }


@router.get("", response_model=List[dict])
def list_courses(
    category_id: Optional[str] = None,
    status: Optional[str] = "published",
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    query = db.query(Course).options(joinedload(Course.teacher))

    if status:
        query = query.filter(Course.status == status)
    if category_id:
        query = query.filter(Course.category_id == category_id)
    if search:
        query = query.filter(Course.title.ilike(f"%{search}%"))

    total = query.count()
    courses = query.order_by(Course.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return [
        {
            **_course_to_list(c),
            "total": total,
            "page": page,
            "page_size": page_size,
        }
        for c in courses
    ]


@router.get("/{course_id}", response_model=dict)
def get_course(course_id: str, db: Session = Depends(get_db)):
    course = (
        db.query(Course)
        .options(joinedload(Course.teacher), joinedload(Course.chapters).joinedload(Chapter.lessons))
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    return _course_to_detail(course)


@router.post("", response_model=dict, status_code=201)
def create_course(
    data: CourseCreate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    course = Course(
        title=data.title,
        description=data.description,
        cover_url=data.cover_url,
        teacher_id=current_user.id,
        category_id=data.category_id,
        price=data.price,
        is_free=data.is_free,
        status="draft",
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return _course_to_detail(course)


@router.put("/{course_id}", response_model=dict)
def update_course(
    course_id: str,
    data: CourseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权修改此课程")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(course, field, value)

    db.commit()
    db.refresh(course)
    return _course_to_detail(course)


@router.delete("/{course_id}", status_code=204)
def delete_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权删除此课程")
    db.delete(course)
    db.commit()


@router.post("/{course_id}/publish", response_model=dict)
def publish_course(
    course_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权操作此课程")

    course.status = "published"
    from datetime import datetime, timezone
    course.published_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(course)
    return _course_to_detail(course)


@router.post("/{course_id}/enroll", response_model=dict)
def enroll_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

    existing = db.query(UserCourse).filter(
        UserCourse.user_id == current_user.id,
        UserCourse.course_id == course_id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="已报名该课程")

    enrollment = UserCourse(user_id=current_user.id, course_id=course_id)
    db.add(enrollment)
    course.total_students = (course.total_students or 0) + 1
    db.commit()

    return {"message": "报名成功"}


# ======== 章节 ========

@router.get("/{course_id}/chapters", response_model=List[ChapterResponse])
def list_chapters(course_id: str, db: Session = Depends(get_db)):
    chapters = (
        db.query(Chapter)
        .options(joinedload(Chapter.lessons))
        .filter(Chapter.course_id == course_id)
        .order_by(Chapter.sort_order)
        .all()
    )
    return [
        ChapterResponse(
            id=str(ch.id),
            course_id=str(ch.course_id),
            title=ch.title,
            sort_order=ch.sort_order,
            lessons=[
                LessonResponse(
                    id=str(l.id),
                    chapter_id=str(l.chapter_id),
                    title=l.title,
                    video_url=l.video_url,
                    video_duration=l.video_duration,
                    content=l.content,
                    sort_order=l.sort_order,
                    is_free=l.is_free,
                    created_at=l.created_at,
                )
                for l in ch.lessons
            ],
        )
        for ch in chapters
    ]


@router.post("/{course_id}/chapters", response_model=ChapterResponse, status_code=201)
def create_chapter(
    course_id: str,
    data: ChapterCreate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权操作")

    max_order = db.query(Chapter).filter(Chapter.course_id == course_id).count()
    chapter = Chapter(course_id=course_id, title=data.title, sort_order=max_order)
    db.add(chapter)
    db.commit()
    db.refresh(chapter)

    return ChapterResponse(
        id=str(chapter.id),
        course_id=str(chapter.course_id),
        title=chapter.title,
        sort_order=chapter.sort_order,
        lessons=[],
    )


@router.put("/chapters/{chapter_id}", response_model=ChapterResponse)
def update_chapter(
    chapter_id: str,
    data: ChapterUpdate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="章节不存在")
    if data.title is not None:
        chapter.title = data.title
    if data.sort_order is not None:
        chapter.sort_order = data.sort_order
    db.commit()
    db.refresh(chapter)

    return ChapterResponse(
        id=str(chapter.id),
        course_id=str(chapter.course_id),
        title=chapter.title,
        sort_order=chapter.sort_order,
        lessons=[],
    )


@router.delete("/chapters/{chapter_id}", status_code=204)
def delete_chapter(
    chapter_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="章节不存在")
    db.delete(chapter)
    db.commit()


# ======== 课时 ========

@router.post("/chapters/{chapter_id}/lessons", response_model=LessonResponse, status_code=201)
def create_lesson(
    chapter_id: str,
    data: LessonCreate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    chapter = db.query(Chapter).filter(Chapter.id == chapter_id).first()
    if not chapter:
        raise HTTPException(status_code=404, detail="章节不存在")

    max_order = db.query(Lesson).filter(Lesson.chapter_id == chapter_id).count()
    lesson = Lesson(
        chapter_id=chapter_id,
        title=data.title,
        video_url=data.video_url,
        video_duration=data.video_duration or 0,
        content=data.content,
        sort_order=max_order,
        is_free=data.is_free,
    )
    db.add(lesson)
    db.commit()
    db.refresh(lesson)

    # 更新课程总课时数
    course = db.query(Course).filter(Course.id == chapter.course_id).first()
    if course:
        course.total_lessons = db.query(Lesson).join(Chapter).filter(Chapter.course_id == course.id).count()
        db.commit()

    return LessonResponse(
        id=str(lesson.id),
        chapter_id=str(lesson.chapter_id),
        title=lesson.title,
        video_url=lesson.video_url,
        video_duration=lesson.video_duration,
        content=lesson.content,
        sort_order=lesson.sort_order,
        is_free=lesson.is_free,
        created_at=lesson.created_at,
    )


@router.put("/lessons/{lesson_id}", response_model=LessonResponse)
def update_lesson(
    lesson_id: str,
    data: LessonUpdate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="课时不存在")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(lesson, field, value)

    db.commit()
    db.refresh(lesson)

    return LessonResponse(
        id=str(lesson.id),
        chapter_id=str(lesson.chapter_id),
        title=lesson.title,
        video_url=lesson.video_url,
        video_duration=lesson.video_duration,
        content=lesson.content,
        sort_order=lesson.sort_order,
        is_free=lesson.is_free,
        created_at=lesson.created_at,
    )


@router.delete("/lessons/{lesson_id}", status_code=204)
def delete_lesson(
    lesson_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="课时不存在")
    db.delete(lesson)
    db.commit()


# ======== 学习记录 ========

@router.post("/learning/progress", response_model=LearningRecordResponse)
def update_progress(
    data: LearningProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.query(LearningRecord).filter(
        LearningRecord.user_id == current_user.id,
        LearningRecord.lesson_id == data.lesson_id,
    ).first()

    if not record:
        record = LearningRecord(
            user_id=current_user.id,
            lesson_id=data.lesson_id,
            progress=data.progress,
            last_position=data.last_position,
            completed=data.completed,
        )
        db.add(record)
    else:
        record.progress = data.progress
        record.last_position = data.last_position
        if data.completed:
            record.completed = True

    db.commit()
    db.refresh(record)

    return LearningRecordResponse(
        lesson_id=str(record.lesson_id),
        progress=record.progress,
        last_position=record.last_position,
        completed=record.completed,
        updated_at=record.updated_at,
    )


@router.get("/learning/my-courses", response_model=List[dict])
def my_courses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enrollments = (
        db.query(UserCourse)
        .options(joinedload(UserCourse.course))
        .filter(UserCourse.user_id == current_user.id)
        .all()
    )

    return [
        {
            "course_id": str(e.course_id),
            "title": e.course.title,
            "cover_url": e.course.cover_url,
            "enrolled_at": e.enrolled_at.isoformat() if e.enrolled_at else None,
            "is_completed": e.is_completed,
            "progress": 0,  # 简化版
        }
        for e in enrollments
    ]
