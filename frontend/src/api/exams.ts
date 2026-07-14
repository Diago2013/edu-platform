import apiClient from './client';
import type { Exam, ExamQuestion, ExamResult } from '@/types';

export const examApi = {
  // 考试列表
  list(params?: { course_id?: string; page?: number; page_size?: number }) {
    return apiClient.get<Exam[]>('/exams', { params });
  },

  // 考试详情
  get(id: string) {
    return apiClient.get<Exam>(`/exams/${id}`);
  },

  // 创建考试
  create(data: {
    course_id: string;
    title: string;
    description?: string;
    duration?: number;
    pass_score?: number;
    total_score?: number;
    start_time?: string;
    end_time?: string;
    questions?: any[];
  }) {
    return apiClient.post<Exam>('/exams', data);
  },

  // 更新考试
  update(id: string, data: Partial<Exam>) {
    return apiClient.put<Exam>(`/exams/${id}`, data);
  },

  // 删除考试
  delete(id: string) {
    return apiClient.delete(`/exams/${id}`);
  },

  // 开始考试
  start(id: string) {
    return apiClient.post<{ id: string; started_at: string; status: string; questions: ExamQuestion[] }>(
      `/exams/${id}/start`
    );
  },

  // 提交考试
  submit(id: string, data: { answers: { question_id: string; answer: string }[] }) {
    return apiClient.post<ExamResult>(`/exams/${id}/submit`, data);
  },

  // 查看成绩
  getResult(examId: string) {
    return apiClient.get<any>(`/exams/${examId}/result`);
  },

  // 添加题目
  addQuestion(examId: string, data: Partial<ExamQuestion>) {
    return apiClient.post<ExamQuestion>(`/exams/${examId}/questions`, data);
  },

  // 更新题目
  updateQuestion(questionId: string, data: Partial<ExamQuestion>) {
    return apiClient.put<ExamQuestion>(`/exams/questions/${questionId}`, data);
  },

  // 删除题目
  deleteQuestion(questionId: string) {
    return apiClient.delete(`/exams/questions/${questionId}`);
  },
};
