from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from datetime import datetime, timezone
from typing import List, Optional
import uuid

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.course import Course, UserCourse
from app.models.order import Order
from app.schemas.order import OrderCreate, OrderResponse, PayRequest, PaymentCallback

router = APIRouter(prefix="/orders", tags=["订单"])


def _order_to_response(order: Order) -> dict:
    return {
        "id": str(order.id),
        "user_id": str(order.user_id),
        "course_id": str(order.course_id),
        "course_title": None,  # 由调用方填充
        "amount": order.amount,
        "status": order.status,
        "payment_method": order.payment_method,
        "payment_id": order.payment_id,
        "paid_at": order.paid_at.isoformat() if order.paid_at else None,
        "created_at": order.created_at.isoformat() if order.created_at else None,
    }


def _order_to_response_full(order: Order) -> dict:
    resp = _order_to_response(order)
    if hasattr(order, "course") and order.course:
        resp["course_title"] = order.course.title
    return resp


@router.post("", response_model=dict, status_code=201)
def create_order(
    data: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """创建订单（选课时付费课程需要先创建订单）"""
    course = db.query(Course).filter(Course.id == data.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")

    if course.is_free or course.price <= 0:
        raise HTTPException(status_code=400, detail="免费课程无需创建订单，直接报名即可")

    # 检查是否已报名
    existing = db.query(UserCourse).filter(
        UserCourse.user_id == current_user.id,
        UserCourse.course_id == data.course_id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="已报名该课程")

    # 检查是否有未支付的订单
    pending_order = db.query(Order).filter(
        Order.user_id == current_user.id,
        Order.course_id == data.course_id,
        Order.status == "pending",
    ).first()
    if pending_order:
        return _order_to_response_full(pending_order)

    # 检查是否有已支付的订单
    paid_order = db.query(Order).filter(
        Order.user_id == current_user.id,
        Order.course_id == data.course_id,
        Order.status == "paid",
    ).first()
    if paid_order:
        raise HTTPException(status_code=400, detail="已支付过该课程")

    order = Order(
        user_id=current_user.id,
        course_id=data.course_id,
        amount=course.price,
        status="pending",
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    resp = _order_to_response(order)
    resp["course_title"] = course.title
    return resp


@router.get("", response_model=List[dict])
def list_orders(
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """我的订单列表"""
    query = (
        db.query(Order)
        .options(joinedload(Order.course))
        .filter(Order.user_id == current_user.id)
    )

    if status:
        query = query.filter(Order.status == status)

    total = query.count()
    orders = (
        query.order_by(Order.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    results = []
    for o in orders:
        resp = _order_to_response(o)
        resp["course_title"] = o.course.title if hasattr(o, "course") and o.course else None
        results.append(resp)
    return results


@router.get("/{order_id}", response_model=dict)
def get_order(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """订单详情"""
    order = (
        db.query(Order)
        .options(joinedload(Order.course))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    if order.user_id != current_user.id and current_user.role not in ("admin",):
        raise HTTPException(status_code=403, detail="无权查看此订单")

    return _order_to_response_full(order)


@router.post("/{order_id}/pay", response_model=dict)
def pay_order(
    order_id: str,
    data: Optional[PayRequest] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """发起支付（模拟：直接标记为已支付并完成报名）"""
    order = (
        db.query(Order)
        .options(joinedload(Order.course))
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="无权操作此订单")
    if order.status != "pending":
        raise HTTPException(status_code=400, detail=f"订单状态不允许支付，当前状态: {order.status}")

    payment_method = data.payment_method if data else "mock"

    # 模拟支付
    order.status = "paid"
    order.payment_method = payment_method
    order.payment_id = f"MOCK{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:8].upper()}"
    order.paid_at = datetime.now(timezone.utc)

    # 自动完成报名
    enrollment = UserCourse(user_id=current_user.id, course_id=order.course_id)
    db.add(enrollment)
    course = db.query(Course).filter(Course.id == order.course_id).first()
    if course:
        course.total_students = (course.total_students or 0) + 1

    db.commit()
    db.refresh(order)

    return {
        "message": "支付成功",
        "order": _order_to_response_full(order),
    }


@router.post("/pay/callback", response_model=dict)
def pay_callback(
    data: PaymentCallback,
    db: Session = Depends(get_db),
):
    """支付回调（模拟：验证订单并更新状态）"""
    # 模拟：真实场景会验证签名
    order = db.query(Order).filter(Order.id == data.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    if order.status not in ("pending",):
        # 防止重复回调
        return {"message": "callback_ignored", "order_status": order.status}

    if data.status == "paid":
        order.status = "paid"
        order.payment_id = data.trade_no
        order.payment_method = order.payment_method or "callback"
        order.paid_at = datetime.now(timezone.utc)

        # 自动完成报名
        existing = db.query(UserCourse).filter(
            UserCourse.user_id == order.user_id,
            UserCourse.course_id == order.course_id,
        ).first()
        if not existing:
            enrollment = UserCourse(user_id=order.user_id, course_id=order.course_id)
            db.add(enrollment)
            course = db.query(Course).filter(Course.id == order.course_id).first()
            if course:
                course.total_students = (course.total_students or 0) + 1

    db.commit()

    return {"message": "success", "order_id": str(order.id), "status": order.status}


@router.post("/{order_id}/cancel", response_model=dict)
def cancel_order(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """取消订单"""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="无权操作此订单")
    if order.status != "pending":
        raise HTTPException(status_code=400, detail=f"订单状态不允许取消，当前状态: {order.status}")

    order.status = "cancelled"
    db.commit()
    db.refresh(order)

    return {
        "message": "订单已取消",
        "order": _order_to_response_full(order),
    }
