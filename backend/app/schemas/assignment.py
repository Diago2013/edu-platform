from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class AssignmentCreate(BaseModel):
    course_id: str
    lesson_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    max_score: float = 100


class AssignmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    max_score: Optional[float] = None


class AssignmentSubmissionCreate(BaseModel):
    content: Optional[str] = None
    file_url: Optional[str] = None


class AssignmentSubmissionGrade(BaseModel):
    score: float
    feedback: Optional[str] = None


class AssignmentSubmissionResponse(BaseModel):
    id: str
    assignment_id: str
    student_id: str
    student_name: Optional[str] = None
    content: Optional[str] = None
    file_url: Optional[str] = None
    score: Optional[float] = None
    feedback: Optional[str] = None
    submitted_at: Optional[datetime] = None
    graded_at: Optional[datetime] = None
    status: str = "submitted"


class AssignmentResponse(BaseModel):
    id: str
    course_id: str
    lesson_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    max_score: float
    created_at: Optional[datetime] = None
    submissions: List[AssignmentSubmissionResponse] = []
    my_submission: Optional[AssignmentSubmissionResponse] = None


class AssignmentListResponse(BaseModel):
    id: str
    course_id: str
    lesson_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    max_score: float
    created_at: Optional[datetime] = None
    submission_count: int = 0
    my_status: Optional[str] = None
    my_score: Optional[float] = None
