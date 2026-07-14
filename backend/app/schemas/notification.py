from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: str
    title: str
    content: Optional[str] = None
    related_id: Optional[str] = None
    is_read: bool = False
    created_at: Optional[datetime] = None


class NotificationListResponse(BaseModel):
    total: int
    unread_count: int
    page: int
    page_size: int
    items: List[NotificationResponse]


class UnreadCountResponse(BaseModel):
    count: int
