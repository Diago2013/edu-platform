from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime


class QuestionCreate(BaseModel):
    type: str  # choice, multiple, fill, judge, essay
    title: str
    options: Optional[Any] = None  # JSON for choice questions
    answer: Optional[str] = None   # correct answer (for auto-grading)
    score: float = 5
    sort_order: int = 0


class QuestionUpdate(BaseModel):
    type: Optional[str] = None
    title: Optional[str] = None
    options: Optional[Any] = None
    answer: Optional[str] = None
    score: Optional[float] = None
    sort_order: Optional[int] = None


class QuestionResponse(BaseModel):
    id: str
    exam_id: str
    type: str
    title: str
    options: Optional[Any] = None
    answer: Optional[str] = None  # only shown to teachers
    score: float
    sort_order: int


class QuestionPublicResponse(BaseModel):
    """Student-facing question (no answer)"""
    id: str
    exam_id: str
    type: str
    title: str
    options: Optional[Any] = None
    score: float
    sort_order: int


class AnswerItem(BaseModel):
    question_id: str
    answer: str


class ExamCreate(BaseModel):
    course_id: str
    title: str
    description: Optional[str] = None
    duration: Optional[int] = None  # minutes
    pass_score: float = 60
    total_score: float = 100
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    questions: List[QuestionCreate] = []


class ExamUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    duration: Optional[int] = None
    pass_score: Optional[float] = None
    total_score: Optional[float] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None


class ExamResponse(BaseModel):
    id: str
    course_id: str
    title: str
    description: Optional[str] = None
    duration: Optional[int] = None
    pass_score: float
    total_score: float
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: Optional[datetime] = None
    questions: List[QuestionResponse] = []


class ExamPublicResponse(BaseModel):
    """Student-facing exam (no answers)"""
    id: str
    course_id: str
    title: str
    description: Optional[str] = None
    duration: Optional[int] = None
    pass_score: float
    total_score: float
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: Optional[datetime] = None
    my_result: Optional["ExamResultResponse"] = None


class ExamListResponse(BaseModel):
    id: str
    course_id: str
    title: str
    description: Optional[str] = None
    duration: Optional[int] = None
    total_score: float
    pass_score: float
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: Optional[datetime] = None
    my_status: Optional[str] = None  # not_started, in_progress, completed
    my_score: Optional[float] = None


class ExamStartResponse(BaseModel):
    id: str
    started_at: datetime
    status: str
    questions: List[QuestionPublicResponse]


class ExamSubmit(BaseModel):
    answers: List[AnswerItem]


class ExamResultResponse(BaseModel):
    id: str
    exam_id: str
    student_id: str
    student_name: Optional[str] = None
    score: Optional[float] = None
    total_score: Optional[float] = None
    answers: Optional[Any] = None  # student's answer JSON
    started_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    status: str
    passed: Optional[bool] = None
    correct_count: Optional[int] = None
    total_count: Optional[int] = None
