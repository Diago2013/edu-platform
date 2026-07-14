from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class CategoryResponse(BaseModel):
    id: str
    name: str
    parent_id: Optional[str] = None
    sort_order: int


class LessonResponse(BaseModel):
    id: str
    chapter_id: str
    title: str
    video_url: Optional[str] = None
    video_duration: int
    content: Optional[str] = None
    sort_order: int
    is_free: bool
    created_at: Optional[datetime] = None


class ChapterResponse(BaseModel):
    id: str
    course_id: str
    title: str
    sort_order: int
    lessons: List[LessonResponse] = []


class CourseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    category_id: Optional[str] = None
    price: float = 0
    is_free: bool = False


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    cover_url: Optional[str] = None
    category_id: Optional[str] = None
    price: Optional[float] = None
    is_free: Optional[bool] = None
    status: Optional[str] = None


class CourseResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    teacher_id: str
    teacher_name: Optional[str] = None
    category_id: Optional[str] = None
    price: float
    is_free: bool
    status: str
    total_students: int
    total_lessons: int
    published_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    chapters: List[ChapterResponse] = []


class CourseListResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    teacher_name: Optional[str] = None
    price: float
    is_free: bool
    status: str
    total_students: int
    total_lessons: int
    created_at: Optional[datetime] = None


class ChapterCreate(BaseModel):
    title: str


class ChapterUpdate(BaseModel):
    title: Optional[str] = None
    sort_order: Optional[int] = None


class LessonCreate(BaseModel):
    title: str
    video_url: Optional[str] = None
    video_duration: Optional[int] = 0
    content: Optional[str] = None
    is_free: bool = False


class LessonUpdate(BaseModel):
    title: Optional[str] = None
    video_url: Optional[str] = None
    video_duration: Optional[int] = None
    content: Optional[str] = None
    is_free: Optional[bool] = None


class LearningProgressUpdate(BaseModel):
    lesson_id: str
    progress: float
    last_position: int = 0
    completed: bool = False


class LearningRecordResponse(BaseModel):
    lesson_id: str
    progress: float
    last_position: int
    completed: bool
    updated_at: Optional[datetime] = None
