from sqlalchemy.orm import Session

from app.models.notification import Notification


def create_notification(
    db: Session,
    user_id: str,
    title: str,
    content: str,
    type: str,
    related_id: str = None,
) -> Notification:
    """创建通知的通用函数，供其他模块调用"""
    notification = Notification(
        user_id=user_id,
        title=title,
        content=content,
        type=type,
        related_id=related_id,
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification
