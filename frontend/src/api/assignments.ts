import apiClient from './client';
import type { Assignment, AssignmentSubmission } from '@/types';

export const assignmentApi = {
  // 作业列表
  list(params?: { course_id?: string; lesson_id?: string; page?: number; page_size?: number }) {
    return apiClient.get<Assignment[]>('/assignments', { params });
  },

  // 作业详情
  get(id: string) {
    return apiClient.get<Assignment>(`/assignments/${id}`);
  },

  // 创建作业
  create(data: {
    course_id: string;
    lesson_id?: string;
    title: string;
    description?: string;
    due_date?: string;
    max_score?: number;
  }) {
    return apiClient.post<Assignment>('/assignments', data);
  },

  // 更新作业
  update(id: string, data: Partial<Assignment>) {
    return apiClient.put<Assignment>(`/assignments/${id}`, data);
  },

  // 删除作业
  delete(id: string) {
    return apiClient.delete(`/assignments/${id}`);
  },

  // 提交作业
  submit(assignmentId: string, data: { content?: string; file_url?: string }) {
    return apiClient.post<AssignmentSubmission>(`/assignments/${assignmentId}/submit`, data);
  },

  // 更新提交
  updateSubmission(assignmentId: string, data: { content?: string; file_url?: string }) {
    return apiClient.put<AssignmentSubmission>(`/assignments/${assignmentId}/submit`, data);
  },

  // 获取所有提交（教师）
  getSubmissions(assignmentId: string) {
    return apiClient.get<AssignmentSubmission[]>(`/assignments/${assignmentId}/submissions`);
  },

  // 批改提交
  gradeSubmission(submissionId: string, data: { score: number; feedback?: string }) {
    return apiClient.post<AssignmentSubmission>(`/assignments/submissions/${submissionId}/grade`, data);
  },
};
