from datetime import datetime, timezone
from typing import Optional, List
import json

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc

from app.api.deps import get_db, get_current_user, require_role
from app.models.user import User
from app.models.exam import Exam, ExamQuestion, ExamResult
from app.models.course import Course
from app.schemas.exam import (
    ExamCreate, ExamUpdate, ExamSubmit, AnswerItem,
    ExamResponse, ExamListResponse, ExamPublicResponse,
    ExamStartResponse, ExamResultResponse,
    QuestionResponse, QuestionPublicResponse,
)

router = APIRouter(prefix="/exams", tags=["考试"])


def _question_to_dict(q: ExamQuestion) -> dict:
    return {
        "id": str(q.id),
        "exam_id": str(q.exam_id),
        "type": q.type,
        "title": q.title,
        "options": q.options,
        "answer": q.answer,
        "score": q.score,
        "sort_order": q.sort_order,
    }


def _question_public_dict(q: ExamQuestion) -> dict:
    return {
        "id": str(q.id),
        "exam_id": str(q.exam_id),
        "type": q.type,
        "title": q.title,
        "options": q.options,
        "score": q.score,
        "sort_order": q.sort_order,
    }


def _result_to_dict(r: ExamResult) -> dict:
    return {
        "id": str(r.id),
        "exam_id": str(r.exam_id),
        "student_id": str(r.student_id),
        "student_name": r.student.nickname if r.student else None,
        "score": r.score,
        "total_score": r.total_score,
        "answers": r.answers,
        "started_at": r.started_at.isoformat() if r.started_at else None,
        "submitted_at": r.submitted_at.isoformat() if r.submitted_at else None,
        "status": r.status,
        "passed": passed,
        "correct_count": correct_count,
        "total_count": total_count,
    }


def _exam_to_full(exam: Exam) -> dict:
    return {
        "id": str(exam.id),
        "course_id": str(exam.course_id),
        "title": exam.title,
        "description": exam.description,
        "duration": exam.duration,
        "pass_score": exam.pass_score,
        "total_score": exam.total_score,
        "start_time": exam.start_time.isoformat() if exam.start_time else None,
        "end_time": exam.end_time.isoformat() if exam.end_time else None,
        "created_at": exam.created_at.isoformat() if exam.created_at else None,
        "questions": [_question_to_dict(q) for q in exam.questions],
    }


# ======== 创建/管理考试（教师） ========

@router.get("", response_model=List[dict])
def list_exams(
    course_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Exam)

    if course_id:
        query = query.filter(Exam.course_id == course_id)

    total = query.count()
    exams = query.order_by(desc(Exam.created_at)).offset((page - 1) * page_size).limit(page_size).all()

    results = []
    for exam in exams:
        my_result = None
        if current_user.role == "student":
            my_result = (
                db.query(ExamResult)
                .filter(
                    ExamResult.exam_id == exam.id,
                    ExamResult.student_id == current_user.id,
                )
                .first()
            )

        my_status = None
        my_score = None
        if my_result:
            my_status = my_result.status
            my_score = my_result.score

        results.append({
            "id": str(exam.id),
            "course_id": str(exam.course_id),
            "title": exam.title,
            "description": exam.description[:200] if exam.description else None,
            "duration": exam.duration,
            "total_score": exam.total_score,
            "pass_score": exam.pass_score,
            "start_time": exam.start_time.isoformat() if exam.start_time else None,
            "end_time": exam.end_time.isoformat() if exam.end_time else None,
            "created_at": exam.created_at.isoformat() if exam.created_at else None,
            "my_status": my_status,
            "my_score": my_score,
        })

    return results


@router.get("/{exam_id}", response_model=dict)
def get_exam(
    exam_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = (
        db.query(Exam)
        .options(joinedload(Exam.questions))
        .filter(Exam.id == exam_id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    # Teacher/admin see full exam with answers
    if current_user.role in ("teacher", "admin"):
        return _exam_to_full(exam)

    # Student sees without answers
    result = _exam_to_full(exam)
    result.pop("questions", None)
    result["questions"] = [_question_public_dict(q) for q in exam.questions]

    my_result = (
        db.query(ExamResult)
        .options(joinedload(ExamResult.student))
        .filter(
            ExamResult.exam_id == exam_id,
            ExamResult.student_id == current_user.id,
        )
        .first()
    )
    result["my_result"] = _result_to_dict(my_result) if my_result else None

    return result


@router.post("", response_model=dict, status_code=201)
def create_exam(
    data: ExamCreate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == data.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权在该课程创建考试")

    # Calculate total from questions
    total_score = data.total_score
    if data.questions:
        total_score = sum(q.score for q in data.questions)

    exam = Exam(
        course_id=data.course_id,
        title=data.title,
        description=data.description,
        duration=data.duration,
        pass_score=data.pass_score,
        total_score=total_score,
        start_time=data.start_time,
        end_time=data.end_time,
    )
    db.add(exam)
    db.flush()

    for idx, q in enumerate(data.questions):
        question = ExamQuestion(
            exam_id=exam.id,
            type=q.type,
            title=q.title,
            options=q.options,
            answer=q.answer,
            score=q.score,
            sort_order=q.sort_order if q.sort_order else idx,
        )
        db.add(question)

    db.commit()
    db.refresh(exam)

    full = (
        db.query(Exam)
        .options(joinedload(Exam.questions))
        .filter(Exam.id == exam.id)
        .first()
    )
    return _exam_to_full(full)


@router.put("/{exam_id}", response_model=dict)
def update_exam(
    exam_id: str,
    data: ExamUpdate,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    course = db.query(Course).filter(Course.id == exam.course_id).first()
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权修改此考试")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(exam, field, value)

    db.commit()
    db.refresh(exam)

    full = (
        db.query(Exam)
        .options(joinedload(Exam.questions))
        .filter(Exam.id == exam.id)
        .first()
    )
    return _exam_to_full(full)


@router.delete("/{exam_id}", status_code=204)
def delete_exam(
    exam_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    course = db.query(Course).filter(Course.id == exam.course_id).first()
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权删除此考试")

    db.delete(exam)
    db.commit()


# ======== 题目管理 ========

@router.get("/{exam_id}/questions", response_model=List[dict])
def list_questions(
    exam_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    questions = (
        db.query(ExamQuestion)
        .filter(ExamQuestion.exam_id == exam_id)
        .order_by(ExamQuestion.sort_order)
        .all()
    )
    return [_question_to_dict(q) for q in questions]


@router.post("/{exam_id}/questions", response_model=dict, status_code=201)
def add_question(
    exam_id: str,
    data: dict,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    max_order = db.query(ExamQuestion).filter(ExamQuestion.exam_id == exam_id).count()

    question = ExamQuestion(
        exam_id=exam_id,
        type=data.get("type", "choice"),
        title=data.get("title", ""),
        options=data.get("options"),
        answer=data.get("answer"),
        score=data.get("score", 5),
        sort_order=data.get("sort_order", max_order),
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return _question_to_dict(question)


@router.put("/questions/{question_id}", response_model=dict)
def update_question(
    question_id: str,
    data: dict,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    question = db.query(ExamQuestion).filter(ExamQuestion.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    for field in ("type", "title", "options", "answer", "score", "sort_order"):
        if field in data:
            setattr(question, field, data[field])

    db.commit()
    db.refresh(question)
    return _question_to_dict(question)


@router.delete("/questions/{question_id}", status_code=204)
def delete_question(
    question_id: str,
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    question = db.query(ExamQuestion).filter(ExamQuestion.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")
    db.delete(question)
    db.commit()


# ======== 学生考试 ========

@router.post("/{exam_id}/start", response_model=dict)
def start_exam(
    exam_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="仅学生可参加考试")

    exam = (
        db.query(Exam)
        .options(joinedload(Exam.questions))
        .filter(Exam.id == exam_id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    # Check time
    now = datetime.now(timezone.utc)
    if exam.start_time and now < exam.start_time:
        raise HTTPException(status_code=400, detail="考试尚未开始")
    if exam.end_time and now > exam.end_time:
        raise HTTPException(status_code=400, detail="考试已结束")

    # Check existing result
    existing = db.query(ExamResult).filter(
        ExamResult.exam_id == exam_id,
        ExamResult.student_id == current_user.id,
    ).first()

    if existing:
        if existing.status == "completed":
            raise HTTPException(status_code=400, detail="您已提交过该考试，不可重复参加")
        # Resume in_progress
        return {
            "id": str(existing.id),
            "started_at": existing.started_at.isoformat() if existing.started_at else None,
            "status": existing.status,
            "questions": [_question_public_dict(q) for q in exam.questions],
        }

    result = ExamResult(
        exam_id=exam_id,
        student_id=current_user.id,
        total_score=exam.total_score,
        started_at=now,
        status="in_progress",
    )
    db.add(result)
    db.commit()
    db.refresh(result)

    return {
        "id": str(result.id),
        "started_at": result.started_at.isoformat() if result.started_at else None,
        "status": result.status,
        "questions": [_question_public_dict(q) for q in exam.questions],
    }


@router.post("/{exam_id}/submit", response_model=dict)
def submit_exam(
    exam_id: str,
    data: ExamSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="仅学生可提交考试")

    exam = (
        db.query(Exam)
        .options(joinedload(Exam.questions))
        .filter(Exam.id == exam_id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    result = db.query(ExamResult).filter(
        ExamResult.exam_id == exam_id,
        ExamResult.student_id == current_user.id,
        ExamResult.status == "in_progress",
    ).first()

    if not result:
        raise HTTPException(status_code=400, detail="未找到进行中的考试，请先开始考试")

    now = datetime.now(timezone.utc)
    result.submitted_at = now
    result.status = "completed"

    # Build answers dict
    answers_dict = {a.question_id: a.answer for a in data.answers}
    result.answers = answers_dict

    # Auto-grade objective questions
    total_auto_score = 0.0
    correct_count = 0
    total_count = len(exam.questions)
    has_essay = False

    for q in exam.questions:
        student_answer = answers_dict.get(str(q.id), "")
        if q.type == "essay":
            has_essay = True
            continue
        if q.answer and student_answer.strip().lower() == q.answer.strip().lower():
            total_auto_score += q.score
            correct_count += 1

    if has_essay:
        # If there are essay questions, set to partial - teacher will grade
        result.score = total_auto_score
        result.status = "submitted"  # Needs manual grading for essays
    else:
        result.score = total_auto_score

    db.commit()
    db.refresh(result)

    return {
        "id": str(result.id),
        "exam_id": str(result.exam_id),
        "score": result.score,
        "total_score": result.total_score,
        "status": result.status,
        "started_at": result.started_at.isoformat() if result.started_at else None,
        "submitted_at": result.submitted_at.isoformat() if result.submitted_at else None,
        "correct_count": correct_count if not has_essay else None,
        "total_count": total_count if not has_essay else None,
        "passed": result.score >= exam.pass_score if result.score is not None else None,
    }


@router.get("/{exam_id}/result", response_model=dict)
def get_exam_result(
    exam_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = (
        db.query(Exam)
        .options(joinedload(Exam.questions))
        .filter(Exam.id == exam_id)
        .first()
    )
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    result = db.query(ExamResult).filter(
        ExamResult.exam_id == exam_id,
        ExamResult.student_id == current_user.id,
    ).first()

    if not result:
        raise HTTPException(status_code=404, detail="未找到考试记录")

    # Calculate stats
    correct_count = 0
    total_count = len(exam.questions)
    answers_details = []

    for q in exam.questions:
        student_answer = result.answers.get(str(q.id), "") if result.answers else ""
        is_correct = None
        if q.answer and result.status == "completed":
            is_correct = student_answer.strip().lower() == q.answer.strip().lower()
            if is_correct:
                correct_count += 1

        answers_details.append({
            "question_id": str(q.id),
            "type": q.type,
            "title": q.title,
            "options": q.options,
            "correct_answer": q.answer if current_user.role in ("teacher", "admin") else None,
            "your_answer": student_answer,
            "score": q.score,
            "is_correct": is_correct,
        })

    return {
        "id": str(result.id),
        "exam_id": str(result.exam_id),
        "exam_title": exam.title,
        "student_id": str(result.student_id),
        "score": result.score,
        "total_score": result.total_score,
        "status": result.status,
        "started_at": result.started_at.isoformat() if result.started_at else None,
        "submitted_at": result.submitted_at.isoformat() if result.submitted_at else None,
        "passed": result.score >= exam.pass_score if result.score is not None else None,
        "correct_count": correct_count,
        "total_count": total_count,
        "answers": answers_details,
    }


# ======== 教师批改主观题 ========

@router.post("/results/{result_id}/grade", response_model=dict)
def grade_exam_result(
    result_id: str,
    data: dict,  # {"score": 85.0}
    current_user: User = Depends(require_role("teacher", "admin")),
    db: Session = Depends(get_db),
):
    result = db.query(ExamResult).filter(ExamResult.id == result_id).first()
    if not result:
        raise HTTPException(status_code=404, detail="考试记录不存在")

    exam = db.query(Exam).filter(Exam.id == result.exam_id).first()
    course = db.query(Course).filter(Course.id == exam.course_id).first()
    if course.teacher_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="无权批改此考试")

    new_score = data.get("score")
    if new_score is not None:
        if new_score > exam.total_score:
            raise HTTPException(status_code=400, detail=f"分数不能超过满分 {exam.total_score}")
        result.score = new_score

    result.status = "completed"
    db.commit()
    db.refresh(result)

    return _result_to_dict(result)
