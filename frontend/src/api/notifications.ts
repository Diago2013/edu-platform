import apiClient from './client';
import type { Notification, NotificationListResponse, UnreadCountResponse } from '@/types';

export const notificationApi = {
  // 获取通知列表
  list(params?: { page?: number; page_size?: number }) {
    return apiClient.get<NotificationListResponse>('/notifications', { params });
  },

  // 获取未读数量
  getUnreadCount() {
    return apiClient.get<UnreadCountResponse>('/notifications/unread');
  },

  // 标记已读
  markAsRead(id: string) {
    return apiClient.post<Notification>(`/notifications/${id}/read`);
  },

  // 全部标记已读
  markAllAsRead() {
    return apiClient.post<{ message: string }>('/notifications/read-all');
  },

  // 删除通知
  delete(id: string) {
    return apiClient.delete(`/notifications/${id}`);
  },
};
