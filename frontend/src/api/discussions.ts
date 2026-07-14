import apiClient from './client';
import type { Discussion, DiscussionCreate, PaginatedResponse } from '@/types';

export const discussionApi = {
  // 获取讨论列表
  list(params?: { course_id?: string; lesson_id?: string; page?: number; page_size?: number }) {
    return apiClient.get<PaginatedResponse<Discussion>>('/discussions', { params });
  },

  // 获取单个讨论详情（含回复）
  get(id: string) {
    return apiClient.get<Discussion>(`/discussions/${id}`);
  },

  // 创建讨论帖或回复
  create(data: DiscussionCreate) {
    return apiClient.post<Discussion>('/discussions', data);
  },

  // 删除自己的帖子
  delete(id: string) {
    return apiClient.delete(`/discussions/${id}`);
  },

  // 点赞/取消点赞
  toggleLike(id: string) {
    return apiClient.post<{ liked: boolean; message: string }>(`/discussions/${id}/like`);
  },
};
