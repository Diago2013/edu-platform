from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class DiscussionCreate(BaseModel):
    course_id: str
    lesson_id: Optional[str] = None
    title: Optional[str] = None
    content: str
    parent_id: Optional[str] = None


class DiscussionReplyCreate(BaseModel):
    content: str
    parent_id: str


class DiscussionLikeResponse(BaseModel):
    id: str
    discussion_id: str
    user_id: str
    created_at: Optional[datetime] = None


class DiscussionResponse(BaseModel):
    id: str
    course_id: Optional[str] = None
    lesson_id: Optional[str] = None
    user_id: str
    user_nickname: Optional[str] = None
    user_avatar: Optional[str] = None
    title: Optional[str] = None
    content: str
    parent_id: Optional[str] = None
    like_count: int = 0
    is_liked: bool = False
    reply_count: int = 0
    replies: List["DiscussionResponse"] = []
    created_at: Optional[datetime] = None


class DiscussionListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[DiscussionResponse]
