import apiClient from './client';
import type { Course, Chapter, Lesson, LearningProgress } from '@/types';

export const courseApi = {
  // 课程列表
  list(params?: { category_id?: string; search?: string; page?: number; page_size?: number }) {
    return apiClient.get<Course[]>('/courses', { params });
  },

  // 课程详情
  get(id: string) {
    return apiClient.get<Course>(`/courses/${id}`);
  },

  // 创建课程
  create(data: { title: string; description?: string; cover_url?: string; price?: number; is_free?: boolean }) {
    return apiClient.post<Course>('/courses', data);
  },

  // 更新课程
  update(id: string, data: Partial<Course>) {
    return apiClient.put<Course>(`/courses/${id}`, data);
  },

  // 删除课程
  delete(id: string) {
    return apiClient.delete(`/courses/${id}`);
  },

  // 发布课程
  publish(id: string) {
    return apiClient.post<Course>(`/courses/${id}/publish`);
  },

  // 报名课程
  enroll(id: string) {
    return apiClient.post(`/courses/${id}/enroll`);
  },

  // 获取章节
  getChapters(courseId: string) {
    return apiClient.get<Chapter[]>(`/courses/${courseId}/chapters`);
  },

  // 创建章节
  createChapter(courseId: string, data: { title: string }) {
    return apiClient.post<Chapter>(`/courses/${courseId}/chapters`, data);
  },

  // 更新章节
  updateChapter(chapterId: string, data: { title?: string; sort_order?: number }) {
    return apiClient.put<Chapter>(`/chapters/${chapterId}`, data);
  },

  // 删除章节
  deleteChapter(chapterId: string) {
    return apiClient.delete(`/chapters/${chapterId}`);
  },

  // 创建课时
  createLesson(chapterId: string, data: { title: string; video_url?: string; content?: string; is_free?: boolean }) {
    return apiClient.post<Lesson>(`/chapters/${chapterId}/lessons`, data);
  },

  // 更新课时
  updateLesson(lessonId: string, data: Partial<Lesson>) {
    return apiClient.put<Lesson>(`/lessons/${lessonId}`, data);
  },

  // 删除课时
  deleteLesson(lessonId: string) {
    return apiClient.delete(`/lessons/${lessonId}`);
  },

  // 更新学习进度
  updateProgress(data: { lesson_id: string; progress: number; last_position?: number; completed?: boolean }) {
    return apiClient.post<LearningProgress>('/courses/learning/progress', data);
  },

  // 我的课程
  myCourses() {
    return apiClient.get('/courses/learning/my-courses');
  },
};
