import apiClient from './client';

export interface Order {
  id: string;
  user_id: string;
  course_id: string;
  course_title?: string;
  amount: number;
  status: 'pending' | 'paid' | 'cancelled' | 'refunded';
  payment_method?: string;
  payment_id?: string;
  paid_at?: string;
  created_at?: string;
}

export const orderApi = {
  // 创建订单
  create(data: { course_id: string }) {
    return apiClient.post<Order>('/orders', data);
  },

  // 我的订单列表
  list(params?: { status?: string; page?: number; page_size?: number }) {
    return apiClient.get<Order[]>('/orders', { params });
  },

  // 订单详情
  get(id: string) {
    return apiClient.get<Order>(`/orders/${id}`);
  },

  // 发起支付（模拟）
  pay(id: string, data?: { payment_method?: string }) {
    return apiClient.post<{ message: string; order: Order }>(`/orders/${id}/pay`, data);
  },

  // 支付回调（模拟）
  payCallback(data: { order_id: string; trade_no: string; status: string; sign: string }) {
    return apiClient.post('/orders/pay/callback', data);
  },

  // 取消订单
  cancel(id: string) {
    return apiClient.post<{ message: string; order: Order }>(`/orders/${id}/cancel`);
  },
};
