from datetime import datetime, timezone
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc

from app.api.deps import get_db, get_current_user, require_role
from app.models.user import User
from app.models.assignment import Assignment, AssignmentSubmission
from app.models.course import Course, UserCourse
from app.services.notification_service import create_notification
from app.schemas.assignment import (
    AssignmentCreate, AssignmentUpdate,
    AssignmentSubmissionCreate, AssignmentSubmissionGrade,
    AssignmentResponse, AssignmentListResponse, AssignmentSubmissionResponse,
)

router = APIRouter(prefix="/assignments", tags=["作业"])


def _submission_to_dict(sub: AssignmentSubmission) -> dict:
    return {
        "id": str(sub.id),
        "assignment_id": str(sub.assignment_id),
        "student_id": str(sub.student_id),
        "student_name": sub.student.nickname if sub.student else None,
        "content": sub.content,
        "file_url": sub.file_url,
        "score": sub.score,
        "feedback": sub.feedback,
        "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
        "graded_at": sub.graded_at.isoformat() if sub.graded_at else None,
        "status": sub.status,
    }


def _assignment_to_detail(assignment: Assignment, current_user: Optional[User] = None) -> dict:
    submissions = []
    my_submission = None

    for sub in assignment.submissions:
        sd = _submission_to_dict(sub)
        submissions.append(sd)
        if current_user and sub.student_id == current_user.id:
            my_submission = sd

    return {
        "id": str(assignment.id),
        "course_id": str(assignment.course_id),
        "lesson_id": str(assignment.lesson_id) if assignment.lesson_id else None,
        "title": assignment.title,
        "description": assignment.description,
        "due_date": assignment.due_date.isoformat() if assignment.due_date else None,
        "max_score": assignment.max_score,
        "created_at": assignment.created_at.isoformat() if assignment.created_at else None,
        "submissions": submissions,
        "my_submission": my_submission,
    }


@router.get("", response_model=List[dict])
def list_assignments(
    course_id: Optional[str] = None,
    lesson_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Assignment)
        .options(joinedload(Assignment.submissions))
    )

    if course_id:
        query = query.filter(Assignment.course_id == course_id)
    if lesson_id:
        query = query.filter(Assignment.lesson_id == lesson_id)

    total = query.count()
    assignments = query.order_by(desc(Assignment.created_at)).offset((page - 1) * page_size).limit(page_size).all()

    results = []
    for a in assignments:
        sub_count = len(a.submissions)
        my_sub = next((s for s in a.submissions if s.student_id == current_user.id), None)
        results.append({
            "id": str(a.id),
            "course_id": str(a.course_id),
            "lesson_id": str(a.lesson_id) if a.lesson_id else None,
            "title": a.title,
            "description": a.description[:200] if a.description else None,
            "due_date": a.due_date.isoformat() if a.due_date else None,
            "max_score": a.max_score,
            "created_at": a.created_at.isoformat() if a.created_at else None,
            "submission_count": sub_count,
            "my_status": my_sub.status if my_sub else None,
            "my_score": my_sub.score if my_sub else None,
        })

    return results


@router.get("/{assignment_id}", response_model=dict)
def get_assignment(
    assignment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assignment = (
        db.query(Assignment)
        .options(joinedload(Assignment.submissions).joinedload(AssignmentSubmission.student))
        .filter(Assignment.id == assignment_id)
        .first()
    )
    if not assignment:
        raise HTTPException(status_code=404, detail="作业不存在")
    return _assignment_to_detail(assignment, current_user)


@router.post("", response_model=dict, status_code=201)
def create_assignment(
    data: AssignmentCreate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == data.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权在该课程创建作业")

    assignment = Assignment(
        course_id=data.course_id,
        lesson_id=data.lesson_id,
        title=data.title,
        description=data.description,
        due_date=data.due_date,
        max_score=data.max_score,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return _assignment_to_detail(assignment, current_user)


@router.put("/{assignment_id}", response_model=dict)
def update_assignment(
    assignment_id: str,
    data: AssignmentUpdate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="作业不存在")

    course = db.query(Course).filter(Course.id == assignment.course_id).first()
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权修改此作业")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(assignment, field, value)

    db.commit()
    db.refresh(assignment)
    return _assignment_to_detail(assignment, current_user)


@router.delete("/{assignment_id}", status_code=204)
def delete_assignment(
    assignment_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="作业不存在")

    course = db.query(Course).filter(Course.id == assignment.course_id).first()
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权删除此作业")

    db.delete(assignment)
    db.commit()


# ======== 提交作业 ========

@router.post("/{assignment_id}/submit", response_model=dict, status_code=201)
def submit_assignment(
    assignment_id: str,
    data: AssignmentSubmissionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="仅学生可提交作业")

    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="作业不存在")

    existing = db.query(AssignmentSubmission).filter(
        AssignmentSubmission.assignment_id == assignment_id,
        AssignmentSubmission.student_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="已提交过该作业，请使用更新接口")

    submission = AssignmentSubmission(
        assignment_id=assignment_id,
        student_id=current_user.id,
        content=data.content,
        file_url=data.file_url,
        status="submitted",
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    # 通知教师：学生提交了作业
    course = db.query(Course).filter(Course.id == assignment.course_id).first()
    if course and course.teacher_id:
        create_notification(
            db=db,
            user_id=str(course.teacher_id),
            title=f"学生提交了作业",
            content=f"学生 {current_user.nickname or current_user.username} 提交了作业「{assignment.title}」",
            type="assignment",
            related_id=str(submission.id),
        )

    return _submission_to_dict(submission)


@router.put("/{assignment_id}/submit", response_model=dict)
def update_submission(
    assignment_id: str,
    data: AssignmentSubmissionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    submission = db.query(AssignmentSubmission).filter(
        AssignmentSubmission.assignment_id == assignment_id,
        AssignmentSubmission.student_id == current_user.id,
    ).first()
    if not submission:
        raise HTTPException(status_code=404, detail="未找到提交记录")

    if submission.status == "graded":
        raise HTTPException(status_code=400, detail="作业已被批改，无法修改")

    if data.content is not None:
        submission.content = data.content
    if data.file_url is not None:
        submission.file_url = data.file_url

    db.commit()
    db.refresh(submission)
    return _submission_to_dict(submission)


# ======== 批改作业 ========

@router.get("/{assignment_id}/submissions", response_model=List[dict])
def list_submissions(
    assignment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin")),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="作业不存在")

    submissions = (
        db.query(AssignmentSubmission)
        .options(joinedload(AssignmentSubmission.student))
        .filter(AssignmentSubmission.assignment_id == assignment_id)
        .order_by(desc(AssignmentSubmission.submitted_at))
        .all()
    )
    return [_submission_to_dict(s) for s in submissions]


@router.post("/submissions/{submission_id}/grade", response_model=dict)
def grade_submission(
    submission_id: str,
    data: AssignmentSubmissionGrade,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    submission = (
        db.query(AssignmentSubmission)
        .options(joinedload(AssignmentSubmission.student))
        .filter(AssignmentSubmission.id == submission_id)
        .first()
    )
    if not submission:
        raise HTTPException(status_code=404, detail="提交记录不存在")

    assignment = db.query(Assignment).filter(Assignment.id == submission.assignment_id).first()
    course = db.query(Course).filter(Course.id == assignment.course_id).first()
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权批改此作业")

    if data.score > assignment.max_score:
        raise HTTPException(status_code=400, detail=f"分数不能超过满分 {assignment.max_score}")

    submission.score = data.score
    submission.feedback = data.feedback
    submission.graded_at = datetime.now(timezone.utc)
    submission.status = "graded"

    db.commit()
    db.refresh(submission)

    # 通知学生：作业已批改
    student = submission.student
    if student:
        create_notification(
            db=db,
            user_id=str(student.id),
            title=f"作业已批改",
            content=f"作业「{assignment.title}」已批改，得分 {data.score}/{assignment.max_score}",
            type="assignment",
            related_id=str(submission.id),
        )

    return _submission_to_dict(submission)
