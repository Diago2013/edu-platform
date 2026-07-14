import apiClient from './client';
import type { TeacherStats, AdminStats, User } from '@/types';

export const teacherApi = {
  // 教师课程列表
  getCourses() {
    return apiClient.get('/teacher/courses');
  },

  // 教师统计
  getStats() {
    return apiClient.get<TeacherStats>('/teacher/stats');
  },
};

export const adminApi = {
  // 用户列表
  getUsers(params?: { page?: number; page_size?: number; role?: string }) {
    return apiClient.get('/admin/users', { params });
  },

  // 切换用户状态
  toggleUserStatus(userId: string, isActive: boolean) {
    return apiClient.put(`/admin/users/${userId}/status`, null, {
      params: { is_active: isActive },
    });
  },

  // 课程列表（管理员）
  getCourses(params?: { status?: string; page?: number; page_size?: number }) {
    return apiClient.get('/admin/courses', { params });
  },

  // 审核课程
  reviewCourse(courseId: string, status: string) {
    return apiClient.put(`/admin/courses/${courseId}/status`, null, {
      params: { status },
    });
  },

  // 统计数据
  getStats() {
    return apiClient.get<AdminStats>('/admin/stats');
  },
};
