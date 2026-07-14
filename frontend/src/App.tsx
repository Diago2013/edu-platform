import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';

import MainLayout from '@/components/layout/MainLayout';
import HomePage from '@/pages/Home';
import LoginPage from '@/pages/Login';
import CoursesPage from '@/pages/Courses';
import CourseDetailPage from '@/pages/CourseDetail';
import LearningPage from '@/pages/Learning';
import DiscussionsPage from '@/pages/Discussions';
import TeacherDashboard from '@/pages/Teacher/Dashboard';
import CourseManagePage from '@/pages/Teacher/CourseManage';
import AssignmentGradingPage from '@/pages/Teacher/AssignmentGrading';
import ExamManagePage from '@/pages/Teacher/ExamManage';
import NotificationsPage from '@/pages/Notifications';
import AdminDashboard from '@/pages/Admin/Dashboard';
import AdminUserManage from '@/pages/Admin/UserManage';
import AssignmentsPage from '@/pages/Assignments';
import ExamsPage from '@/pages/Exams';
import OrdersPage from '@/pages/Orders';

const App: React.FC = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<LoginPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:id" element={<CourseDetailPage />} />
            <Route path="/learning/:lessonId" element={<LearningPage />} />
            <Route path="/courses/:courseId/discussions" element={<DiscussionsPage />} />
            <Route path="/courses/:courseId/discussions/:lessonId" element={<DiscussionsPage />} />
            <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
            <Route path="/teacher/courses" element={<CourseManagePage />} />
            <Route path="/teacher/assignments" element={<AssignmentGradingPage />} />
            <Route path="/teacher/exams" element={<ExamManagePage />} />
            <Route path="/assignments" element={<AssignmentsPage />} />
            <Route path="/exams" element={<ExamsPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUserManage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
};

export default App;
