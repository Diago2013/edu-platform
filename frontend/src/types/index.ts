// 用户类型
export interface User {
  id: string;
  username: string;
  email: string;
  nickname?: string;
  avatar_url?: string;
  role: 'student' | 'teacher' | 'admin';
  phone?: string;
  is_active: boolean;
  created_at?: string;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  nickname?: string;
  role?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

// 课程类型
export interface Course {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  teacher_id: string;
  teacher_name?: string;
  category_id?: string;
  price: number;
  is_free: boolean;
  status: string;
  total_students: number;
  total_lessons: number;
  published_at?: string;
  created_at?: string;
  chapters?: Chapter[];
}

export interface Chapter {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  chapter_id: string;
  title: string;
  video_url?: string;
  video_duration: number;
  content?: string;
  sort_order: number;
  is_free: boolean;
  created_at?: string;
}

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  page_size: number;
  items: T[];
}

// 学习记录
export interface LearningProgress {
  lesson_id: string;
  progress: number;
  last_position: number;
  completed: boolean;
  updated_at?: string;
}

// 作业类型
export interface Assignment {
  id: string;
  course_id: string;
  lesson_id?: string;
  title: string;
  description?: string;
  due_date?: string;
  max_score: number;
  created_at?: string;
  submissions?: AssignmentSubmission[];
  my_submission?: AssignmentSubmission | null;
  submission_count?: number;
  my_status?: string;
  my_score?: number;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  student_name?: string;
  content?: string;
  file_url?: string;
  score?: number;
  feedback?: string;
  submitted_at?: string;
  graded_at?: string;
  status: string;
}

// 考试类型
export interface Exam {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  duration?: number;
  pass_score: number;
  total_score: number;
  start_time?: string;
  end_time?: string;
  created_at?: string;
  questions?: ExamQuestion[];
  my_result?: ExamResult | null;
  my_status?: string;
  my_score?: number;
}

export interface ExamQuestion {
  id: string;
  exam_id: string;
  type: 'choice' | 'multiple' | 'fill' | 'judge' | 'essay';
  title: string;
  options?: any;
  answer?: string;
  score: number;
  sort_order: number;
}

export interface ExamResult {
  id: string;
  exam_id: string;
  student_id: string;
  student_name?: string;
  score?: number;
  total_score?: number;
  answers?: any;
  started_at?: string;
  submitted_at?: string;
  status: string;
  passed?: boolean;
  correct_count?: number;
  total_count?: number;
}

// 教师统计
export interface TeacherStats {
  total_courses: number;
  total_students: number;
  published_courses: number;
  draft_courses: number;
}

// 管理后台统计
// 讨论类型
export interface Discussion {
  id: string;
  course_id?: string;
  lesson_id?: string;
  user_id: string;
  user_nickname?: string;
  user_avatar?: string;
  title?: string;
  content: string;
  parent_id?: string;
  like_count: number;
  is_liked: boolean;
  reply_count: number;
  replies: Discussion[];
  created_at?: string;
}

export interface DiscussionCreate {
  course_id: string;
  lesson_id?: string;
  title?: string;
  content: string;
  parent_id?: string;
}

// 通知类型
export interface Notification {
  id: string;
  user_id: string;
  type: 'system' | 'assignment' | 'exam' | 'discussion' | 'course';
  title: string;
  content?: string;
  related_id?: string;
  is_read: boolean;
  created_at?: string;
}

export interface NotificationListResponse {
  total: number;
  unread_count: number;
  page: number;
  page_size: number;
  items: Notification[];
}

export interface UnreadCountResponse {
  count: number;
}

export interface AdminStats {
  total_users: number;
  total_teachers: number;
  total_students: number;
  total_courses: number;
  published_courses: number;
  total_orders: number;
  paid_orders: number;
}
