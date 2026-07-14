from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.discussion import Discussion, DiscussionLike
from app.schemas.discussion import (
    DiscussionCreate,
)
from app.services.notification_service import create_notification

router = APIRouter(prefix="/discussions", tags=["讨论"])


def _build_discussion_response(
    discussion: Discussion,
    current_user_id: Optional[str] = None,
    include_replies: bool = False,
) -> dict:
    """构建讨论响应"""
    user = discussion.user

    result = {
        "id": str(discussion.id),
        "course_id": str(discussion.course_id) if discussion.course_id else None,
        "lesson_id": str(discussion.lesson_id) if discussion.lesson_id else None,
        "user_id": str(discussion.user_id),
        "user_nickname": user.nickname if user else None,
        "user_avatar": user.avatar_url if user else None,
        "title": discussion.title,
        "content": discussion.content,
        "parent_id": str(discussion.parent_id) if discussion.parent_id else None,
        "like_count": len(discussion.likes) if discussion.likes else 0,
        "is_liked": any(str(like.user_id) == current_user_id for like in discussion.likes) if current_user_id and discussion.likes else False,
        "reply_count": len(discussion.replies) if discussion.replies else 0,
        "replies": [],
        "created_at": discussion.created_at.isoformat() if discussion.created_at else None,
    }

    if include_replies and discussion.replies:
        result["replies"] = [
            _build_discussion_reply(reply, current_user_id)
            for reply in sorted(discussion.replies, key=lambda r: r.created_at or datetime.min)
        ]

    return result


def _build_discussion_reply(reply: Discussion, current_user_id: Optional[str] = None) -> dict:
    reply_user = reply.user
    return {
        "id": str(reply.id),
        "course_id": str(reply.course_id) if reply.course_id else None,
        "lesson_id": str(reply.lesson_id) if reply.lesson_id else None,
        "user_id": str(reply.user_id),
        "user_nickname": reply_user.nickname if reply_user else None,
        "user_avatar": reply_user.avatar_url if reply_user else None,
        "title": reply.title,
        "content": reply.content,
        "parent_id": str(reply.parent_id) if reply.parent_id else None,
        "like_count": len(reply.likes) if reply.likes else 0,
        "is_liked": any(str(like.user_id) == current_user_id for like in reply.likes) if current_user_id and reply.likes else False,
        "reply_count": 0,
        "replies": [],
        "created_at": reply.created_at.isoformat() if reply.created_at else None,
    }


@router.get("", response_model=dict)
def list_discussions(
    course_id: Optional[str] = None,
    lesson_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """获取讨论帖列表（仅顶级帖子，不含回复）"""
    query = (
        db.query(Discussion)
        .options(joinedload(Discussion.user), joinedload(Discussion.likes), joinedload(Discussion.replies))
        .filter(Discussion.parent_id.is_(None))
    )

    if course_id:
        query = query.filter(Discussion.course_id == course_id)
    if lesson_id:
        query = query.filter(Discussion.lesson_id == lesson_id)

    total = query.count()
    discussions = (
        query.order_by(Discussion.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    current_user_id = str(current_user.id) if current_user else None

    items = [
        _build_discussion_response(d, current_user_id, include_replies=False)
        for d in discussions
    ]

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": items,
    }


@router.get("/{discussion_id}", response_model=dict)
def get_discussion(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """获取单个讨论帖详情（含回复）"""
    discussion = (
        db.query(Discussion)
        .options(
            joinedload(Discussion.user),
            joinedload(Discussion.likes),
            joinedload(Discussion.replies).joinedload(Discussion.user),
            joinedload(Discussion.replies).joinedload(Discussion.likes),
        )
        .filter(Discussion.id == discussion_id)
        .first()
    )

    if not discussion:
        raise HTTPException(status_code=404, detail="讨论帖不存在")

    current_user_id = str(current_user.id) if current_user else None
    return _build_discussion_response(discussion, current_user_id, include_replies=True)


@router.post("", response_model=dict, status_code=201)
def create_discussion(
    data: DiscussionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建讨论帖或回复"""
    if data.parent_id:
        # 检查父帖子是否存在
        parent = db.query(Discussion).filter(Discussion.id == data.parent_id).first()
        if not parent:
            raise HTTPException(status_code=404, detail="父帖子不存在")

        discussion = Discussion(
            course_id=parent.course_id,
            lesson_id=parent.lesson_id,
            user_id=current_user.id,
            title=None,
            content=data.content,
            parent_id=data.parent_id,
        )
    else:
        if not data.title:
            raise HTTPException(status_code=400, detail="帖子标题不能为空")

        discussion = Discussion(
            course_id=data.course_id,
            lesson_id=data.lesson_id,
            user_id=current_user.id,
            title=data.title,
            content=data.content,
        )

    db.add(discussion)
    db.commit()
    db.refresh(discussion)

    # 重新查询以获取关联数据
    discussion = (
        db.query(Discussion)
        .options(joinedload(Discussion.user), joinedload(Discussion.likes))
        .filter(Discussion.id == discussion.id)
        .first()
    )

    # 如果是回复，通知原帖作者
    if data.parent_id and parent:
        parent_author_id = str(parent.user_id)
        if parent_author_id != str(current_user.id):
            create_notification(
                db=db,
                user_id=parent_author_id,
                title=f"收到了新的回复",
                content=f"{current_user.nickname or current_user.username} 回复了你的讨论「{parent.title or parent.content[:50]}」",
                type="discussion",
                related_id=str(discussion.id),
            )

    current_user_id = str(current_user.id)
    return _build_discussion_response(discussion, current_user_id, include_replies=False)


@router.delete("/{discussion_id}", status_code=204)
def delete_discussion(
    discussion_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """删除自己的讨论帖或回复"""
    discussion = db.query(Discussion).filter(Discussion.id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论帖不存在")
    if str(discussion.user_id) != str(current_user.id) and current_user.role not in ("admin",):
        raise HTTPException(status_code=403, detail="无权删除此帖子")

    db.delete(discussion)
    db.commit()


@router.post("/{discussion_id}/like", response_model=dict)
def toggle_like(
    discussion_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """点赞/取消点赞"""
    discussion = db.query(Discussion).filter(Discussion.id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论帖不存在")

    existing_like = db.query(DiscussionLike).filter(
        DiscussionLike.discussion_id == discussion_id,
        DiscussionLike.user_id == current_user.id,
    ).first()

    if existing_like:
        db.delete(existing_like)
        db.commit()
        return {"liked": False, "message": "已取消点赞"}
    else:
        like = DiscussionLike(
            discussion_id=discussion_id,
            user_id=current_user.id,
        )
        db.add(like)
        db.commit()
        return {"liked": True, "message": "点赞成功"}
