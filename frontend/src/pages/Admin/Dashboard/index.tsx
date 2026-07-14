import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Spin, Typography } from 'antd';
import { UserOutlined, BookOutlined, TeamOutlined, DollarOutlined } from '@ant-design/icons';
import { adminApi } from '@/api/teacher';
import type { AdminStats } from '@/types';

const { Title } = Typography;

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getStats().then((res) => {
      setStats(res.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  return (
    <div>
      <Title level={3}>管理后台</Title>
      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card><Statistic title="总用户数" value={stats?.total_users || 0} prefix={<TeamOutlined />} /></Card>
        </Col>
        <Col xs={12} md={6}>
          <Card><Statistic title="教师数" value={stats?.total_teachers || 0} prefix={<UserOutlined />} /></Card>
        </Col>
        <Col xs={12} md={6}>
          <Card><Statistic title="学生数" value={stats?.total_students || 0} prefix={<TeamOutlined />} /></Card>
        </Col>
        <Col xs={12} md={6}>
          <Card><Statistic title="课程总数" value={stats?.total_courses || 0} prefix={<BookOutlined />} /></Card>
        </Col>
        <Col xs={12} md={6}>
          <Card><Statistic title="已发布课程" value={stats?.published_courses || 0} prefix={<BookOutlined />} valueStyle={{ color: '#3f8600' }} /></Card>
        </Col>
        <Col xs={12} md={6}>
          <Card><Statistic title="总订单" value={stats?.total_orders || 0} prefix={<DollarOutlined />} /></Card>
        </Col>
        <Col xs={12} md={6}>
          <Card><Statistic title="已支付订单" value={stats?.paid_orders || 0} prefix={<DollarOutlined />} valueStyle={{ color: '#3f8600' }} /></Card>
        </Col>
      </Row>
    </div>
  );
};

export default AdminDashboard;
