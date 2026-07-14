import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card, Typography, Spin, Button, List, Input, Form, Space, Tag,
  Empty, Avatar, message, Modal, Tooltip, Divider, Pagination,
} from 'antd';
import {
  LikeOutlined, LikeFilled, MessageOutlined, DeleteOutlined,
  UserOutlined, PlusOutlined, ArrowLeftOutlined,
} from '@ant-design/icons';
import { discussionApi } from '@/api/discussions';
import { useAuthStore } from '@/stores/authStore';
import type { Discussion } from '@/types';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const DiscussionsPage: React.FC = () => {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId?: string }>();
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuthStore();

  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  // 创建帖子
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createForm] = Form.useForm();

  // 回复
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const loadDiscussions = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, page_size: pageSize };
      if (courseId) params.course_id = courseId;
      if (lessonId) params.lesson_id = lessonId;
      const res = await discussionApi.list(params);
      setDiscussions(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {
      message.error('加载讨论列表失败');
    } finally {
      setLoading(false);
    }
  }, [courseId, lessonId, page, pageSize]);

  useEffect(() => {
    loadDiscussions();
  }, [loadDiscussions]);

  const handleCreate = async (values: any) => {
    if (!isLoggedIn) {
      message.info('请先登录');
      navigate('/login');
      return;
    }
    setCreateLoading(true);
    try {
      await discussionApi.create({
        course_id: courseId || values.course_id,
        lesson_id: lessonId,
        title: values.title,
        content: values.content,
      });
      message.success('发布成功');
      setCreateModalOpen(false);
      createForm.resetFields();
      setPage(1);
      loadDiscussions();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '发布失败');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleReply = async (parentId: string) => {
    if (!isLoggedIn) {
      message.info('请先登录');
      navigate('/login');
      return;
    }
    const content = replyMap[parentId]?.trim();
    if (!content) {
      message.warning('请输入回复内容');
      return;
    }
    try {
      await discussionApi.create({
        course_id: courseId || '',
        content,
        parent_id: parentId,
      });
      message.success('回复成功');
      setReplyMap((prev) => ({ ...prev, [parentId]: '' }));
      loadDiscussions();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '回复失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await discussionApi.delete(id);
      message.success('删除成功');
      loadDiscussions();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '删除失败');
    }
  };

  const handleLike = async (id: string) => {
    if (!isLoggedIn) {
      message.info('请先登录');
      navigate('/login');
      return;
    }
    try {
      await discussionApi.toggleLike(id);
      loadDiscussions();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '操作失败');
    }
  };

  const handleViewDetail = async (discussion: Discussion) => {
    try {
      const res = await discussionApi.get(discussion.id);
      // 直接用详情替换当前列表中的项
      setDiscussions((prev) =>
        prev.map((d) => (d.id === discussion.id ? res.data : d))
      );
    } catch {
      message.error('加载详情失败');
    }
  };

  const renderDiscussion = (item: Discussion, isReply = false) => (
    <List.Item
      key={item.id}
      style={{
        paddingLeft: isReply ? 48 : 0,
        borderBottom: isReply ? 'none' : undefined,
      }}
      actions={
        isReply
          ? [
              <Tooltip title={item.is_liked ? '取消点赞' : '点赞'} key="like">
                <span onClick={() => handleLike(item.id)} style={{ cursor: 'pointer' }}>
                  {item.is_liked ? <LikeFilled style={{ color: '#1677ff' }} /> : <LikeOutlined />}
                  <span style={{ marginLeft: 4 }}>{item.like_count || 0}</span>
                </span>
              </Tooltip>,
              ...(String(item.user_id) === String(user?.id)
                ? [
                    <Tooltip title="删除" key="delete">
                      <DeleteOutlined
                        style={{ color: '#ff4d4f', cursor: 'pointer' }}
                        onClick={() => handleDelete(item.id)}
                      />
                    </Tooltip>,
                  ]
                : []),
            ]
          : [
              <Tooltip title={item.is_liked ? '取消点赞' : '点赞'} key="like">
                <span onClick={() => handleLike(item.id)} style={{ cursor: 'pointer' }}>
                  {item.is_liked ? <LikeFilled style={{ color: '#1677ff' }} /> : <LikeOutlined />}
                  <span style={{ marginLeft: 4 }}>{item.like_count || 0}</span>
                </span>
              </Tooltip>,
              <Tooltip title="回复" key="reply">
                <span style={{ cursor: 'pointer' }}>
                  <MessageOutlined />
                  <span style={{ marginLeft: 4 }}>{item.reply_count || 0}</span>
                </span>
              </Tooltip>,
              ...(String(item.user_id) === String(user?.id)
                ? [
                    <Tooltip title="删除" key="delete">
                      <DeleteOutlined
                        style={{ color: '#ff4d4f', cursor: 'pointer' }}
                        onClick={() => handleDelete(item.id)}
                      />
                    </Tooltip>,
                  ]
                : []),
            ]
      }
    >
      <List.Item.Meta
        avatar={
          <Avatar icon={<UserOutlined />} src={item.user_avatar} />
        }
        title={
          <Space>
            <Text strong>{item.user_nickname || '匿名用户'}</Text>
            {!isReply && item.title && (
              <Text style={{ fontSize: 15 }}>{item.title}</Text>
            )}
            <Text type="secondary" style={{ fontSize: 12 }}>
              {item.created_at ? new Date(item.created_at).toLocaleString('zh-CN') : ''}
            </Text>
          </Space>
        }
        description={
          <div>
            <Paragraph style={{ marginBottom: 8 }}>{item.content}</Paragraph>
            {/* 回复列表 */}
            {!isReply && item.replies && item.replies.length > 0 && (
              <div style={{
                background: '#fafafa',
                borderRadius: 6,
                padding: '8px 12px',
                marginTop: 8,
              }}>
                {item.replies.map((reply) => renderDiscussion(reply, true))}
              </div>
            )}
            {/* 回复输入框 */}
            {!isReply && (
              <div style={{ marginTop: 8 }}>
                <Space.Compact style={{ width: '100%' }}>
                  <Input
                    placeholder="输入回复..."
                    value={replyMap[item.id] || ''}
                    onChange={(e) =>
                      setReplyMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    onPressEnter={() => handleReply(item.id)}
                    style={{ flex: 1 }}
                  />
                  <Button type="primary" onClick={() => handleReply(item.id)}>
                    回复
                  </Button>
                </Space.Compact>
              </div>
            )}
          </div>
        }
      />
    </List.Item>
  );

  return (
    <div>
      {/* 头部 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Space>
          {courseId && (
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(`/courses/${courseId}`)}
            >
              返回课程
            </Button>
          )}
          <Title level={3} style={{ margin: 0 }}>讨论区</Title>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            if (!isLoggedIn) {
              message.info('请先登录');
              navigate('/login');
              return;
            }
            setCreateModalOpen(true);
          }}
        >
          发布帖子
        </Button>
      </div>

      {/* 讨论列表 */}
      <Spin spinning={loading}>
        {discussions.length === 0 ? (
          <Empty description="暂无讨论，快来发起第一个话题吧！" />
        ) : (
          <Card>
            <List
              dataSource={discussions}
              renderItem={(item) => renderDiscussion(item)}
              itemLayout="vertical"
            />
            {total > pageSize && (
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <Pagination
                  current={page}
                  total={total}
                  pageSize={pageSize}
                  onChange={(p) => setPage(p)}
                />
              </div>
            )}
          </Card>
        )}
      </Spin>

      {/* 创建帖子弹窗 */}
      <Modal
        title="发布新帖"
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreate}
        >
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="给帖子起个标题" maxLength={200} />
          </Form.Item>
          <Form.Item
            name="content"
            label="内容"
            rules={[{ required: true, message: '请输入内容' }]}
          >
            <TextArea rows={6} placeholder="写下你的想法..." />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setCreateModalOpen(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={createLoading}>
                发布
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default DiscussionsPage;
