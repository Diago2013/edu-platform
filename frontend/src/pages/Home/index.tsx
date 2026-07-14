import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Typography, Space, Button, Spin } from 'antd';
import { BookOutlined, TeamOutlined, PlayCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { courseApi } from '@/api/courses';
import type { Course } from '@/types';

const { Title, Paragraph } = Typography;

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    courseApi.list({ page_size: 6 }).then((res) => {
      setCourses(res.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero 区域 */}
      <div style={{
        background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
        margin: -24,
        marginBottom: 0,
        padding: '80px 24px',
        textAlign: 'center',
        color: '#fff',
      }}>
        <Title level={1} style={{ color: '#fff', marginBottom: 16 }}>
          在线教育平台
        </Title>
        <Paragraph style={{ color: 'rgba(255,255,255,0.85)', fontSize: 18, maxWidth: 600, margin: '0 auto 32px' }}>
          优质课程，名师直播，随时随地学习
        </Paragraph>
        <Space size="large">
          <Button type="default" size="large" onClick={() => navigate('/courses')}>
            浏览课程
          </Button>
          <Button ghost size="large" onClick={() => navigate('/register')}>
            立即注册
          </Button>
        </Space>
      </div>

      {/* 特色介绍 */}
      <Row gutter={[24, 24]} style={{ marginTop: 48 }}>
        <Col xs={24} sm={12} md={6}>
          <Card hoverable>
            <PlayCircleOutlined style={{ fontSize: 36, color: '#1677ff' }} />
            <Title level={4}>视频课程</Title>
            <Paragraph type="secondary">高清视频，随时回放</Paragraph>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card hoverable>
            <FileTextOutlined style={{ fontSize: 36, color: '#1677ff' }} />
            <Title level={4}>在线作业</Title>
            <Paragraph type="secondary">提交批改，即时反馈</Paragraph>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card hoverable>
            <BookOutlined style={{ fontSize: 36, color: '#1677ff' }} />
            <Title level={4}>考试测评</Title>
            <Paragraph type="secondary">自动评分，查漏补缺</Paragraph>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card hoverable>
            <TeamOutlined style={{ fontSize: 36, color: '#1677ff' }} />
            <Title level={4}>互动讨论</Title>
            <Paragraph type="secondary">师生互动，答疑解惑</Paragraph>
          </Card>
        </Col>
      </Row>

      {/* 推荐课程 */}
      <div style={{ marginTop: 48 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Title level={3}>推荐课程</Title>
          <Button type="link" onClick={() => navigate('/courses')}>查看全部 →</Button>
        </div>
        <Spin spinning={loading}>
          <Row gutter={[16, 16]}>
            {courses.map((course) => (
              <Col xs={24} sm={12} md={8} key={course.id}>
                <Card
                  hoverable
                  cover={
                    <div style={{
                      height: 160,
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: 24,
                    }}>
                      {course.title[0]}
                    </div>
                  }
                  onClick={() => navigate(`/courses/${course.id}`)}
                >
                  <Card.Meta
                    title={course.title}
                    description={
                      <Space>
                        <span>{course.is_free ? '免费' : `¥${course.price}`}</span>
                        <span>· {course.total_lessons}课时</span>
                      </Space>
                    }
                  />
                </Card>
              </Col>
            ))}
          </Row>
        </Spin>
      </div>
    </div>
  );
};

export default HomePage;
