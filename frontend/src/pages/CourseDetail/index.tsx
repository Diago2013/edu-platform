import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Typography, Spin, Button, Collapse, Tag, Space, message, List, Divider } from 'antd';
import { PlayCircleOutlined, LockOutlined, TeamOutlined, ClockCircleOutlined, ShoppingOutlined } from '@ant-design/icons';
import { courseApi } from '@/api/courses';
import { orderApi, type Order } from '@/api/orders';
import { useAuthStore } from '@/stores/authStore';
import PayOrderModal from '@/components/order/PayOrderModal';
import type { Course } from '@/types';

const { Title, Paragraph } = Typography;

const CourseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuthStore();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (id) {
      courseApi.get(id).then((res) => {
        setCourse(res.data);
      }).finally(() => setLoading(false));
    }
  }, [id]);

  const handleEnroll = async () => {
    if (!isLoggedIn) {
      message.info('请先登录');
      navigate('/login');
      return;
    }
    if (!course) return;

    // 免费课程：直接报名
    if (course.is_free || course.price <= 0) {
      setEnrolling(true);
      try {
        await courseApi.enroll(course.id);
        message.success('报名成功，开始学习吧！');
      } catch (err: any) {
        message.error(err.response?.data?.detail || '报名失败');
      } finally {
        setEnrolling(false);
      }
      return;
    }

    // 收费课程：创建订单
    setEnrolling(true);
    try {
      const res = await orderApi.create({ course_id: course.id });
      setCurrentOrder(res.data);
      setPayModalOpen(true);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '创建订单失败');
    } finally {
      setEnrolling(false);
    }
  };

  const handlePaySuccess = () => {
    message.success('报名成功！开始学习吧！');
    // 重新加载课程详情以刷新状态
    if (id) {
      courseApi.get(id).then((res) => setCourse(res.data));
    }
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!course) return <div>课程不存在</div>;

  const totalDuration = course.chapters?.reduce((acc, ch) =>
    acc + (ch.lessons?.reduce((sum, l) => sum + l.video_duration, 0) || 0), 0) || 0;

  const isEnrolled = false; // 简化处理

  return (
    <div>
      {/* 课程头部 */}
      <Card style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div style={{
            width: 300,
            height: 180,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 36,
            fontWeight: 'bold',
          }}>
            {course.title.slice(0, 2)}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <Title level={3}>{course.title}</Title>
            <Space wrap>
              <span>👨‍🏫 {course.teacher_name}</span>
              <span><TeamOutlined /> {course.total_students} 人已报名</span>
              <span><ClockCircleOutlined /> {Math.floor(totalDuration / 60)} 分钟</span>
              <span>📚 {course.total_lessons} 课时</span>
            </Space>
            <div style={{ marginTop: 16, marginBottom: 16 }}>
              {course.is_free ? (
                <Tag color="green" style={{ fontSize: 16, padding: '4px 12px' }}>免费</Tag>
              ) : (
                <Space>
                  <span style={{ color: '#f5222d', fontSize: 24, fontWeight: 'bold' }}>¥{course.price}</span>
                </Space>
              )}
            </div>
            <Paragraph>{course.description}</Paragraph>
            <Space>
              {course.is_free || course.price <= 0 ? (
                <Button
                  type="primary"
                  size="large"
                  onClick={handleEnroll}
                  loading={enrolling}
                >
                  立即报名
                </Button>
              ) : (
                <Button
                  type="primary"
                  size="large"
                  icon={<ShoppingOutlined />}
                  onClick={handleEnroll}
                  loading={enrolling}
                >
                  立即报名（¥{course.price}）
                </Button>
              )}
            </Space>
          </div>
        </div>
      </Card>

      {/* 章节列表 */}
      <Card title="课程目录">
        <Collapse
          defaultActiveKey={course.chapters?.length ? [course.chapters[0].id] : []}
          items={course.chapters?.map((chapter) => ({
            key: chapter.id,
            label: (
              <span>
                <strong>第{chapter.sort_order + 1}章：{chapter.title}</strong>
                <span style={{ marginLeft: 12, color: '#999' }}>
                  ({chapter.lessons?.length || 0}课时)
                </span>
              </span>
            ),
            children: (
              <List
                dataSource={chapter.lessons || []}
                renderItem={(lesson) => (
                  <List.Item
                    actions={[
                      lesson.is_free
                        ? <Tag color="green">免费试看</Tag>
                        : <Tag>会员课程</Tag>,
                    ]}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      if (isLoggedIn || lesson.is_free) {
                        navigate(`/learning/${lesson.id}?courseId=${course.id}`);
                      } else {
                        message.info('请先登录');
                        navigate('/login');
                      }
                    }}
                  >
                    <List.Item.Meta
                      avatar={
                        lesson.video_url
                          ? <PlayCircleOutlined style={{ fontSize: 20, color: '#1677ff' }} />
                          : <LockOutlined style={{ fontSize: 20, color: '#999' }} />
                      }
                      title={lesson.title}
                      description={
                        lesson.video_duration > 0
                          ? `${Math.floor(lesson.video_duration / 60)}:${(lesson.video_duration % 60).toString().padStart(2, '0')}`
                          : undefined
                      }
                    />
                  </List.Item>
                )}
              />
            ),
          }))}
        />
      </Card>

      {/* 支付弹窗 */}
      <PayOrderModal
        open={payModalOpen}
        order={currentOrder}
        onClose={() => setPayModalOpen(false)}
        onSuccess={handlePaySuccess}
      />
    </div>
  );
};

export default CourseDetailPage;
