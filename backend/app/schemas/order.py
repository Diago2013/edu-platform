from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class OrderCreate(BaseModel):
    course_id: str


class OrderResponse(BaseModel):
    id: str
    user_id: str
    course_id: str
    course_title: Optional[str] = None
    amount: float
    status: str
    payment_method: Optional[str] = None
    payment_id: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class PayRequest(BaseModel):
    payment_method: str = "mock"


class PaymentCallback(BaseModel):
    order_id: str
    trade_no: str
    status: str = "paid"
    sign: str = "mock_signature"
