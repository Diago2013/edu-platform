import React, { useEffect, useState } from 'react';
import { List, Tag, Typography, Button, Space, Empty, Popconfirm, message, Spin, Badge } from 'antd';
import {
  BellOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  ReadOutlined,
  FileTextOutlined,
  MessageOutlined,
  BookOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '@/api/notifications';
import type { Notification } from '@/types';

const { Title, Text } = Typography;

const typeConfig: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  system: { color: 'default', icon: <BellOutlined />, label: '系统' },
  assignment: { color: 'blue', icon: <FileTextOutlined />, label: '作业' },
  exam: { color: 'purple', icon: <ReadOutlined />, label: '考试' },
  discussion: { color: 'green', icon: <MessageOutlined />, label: '讨论' },
  course: { color: 'orange', icon: <BookOutlined />, label: '课程' },
};

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationApi.list({ page, page_size: pageSize });
      setNotifications(res.data.items);
      setTotal(res.data.total);
      setUnreadCount(res.data.unread_count);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [page]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      fetchNotifications();
    } catch {
      message.error('操作失败');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      message.success('全部标记已读');
      fetchNotifications();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationApi.delete(id);
      message.success('已删除');
      fetchNotifications();
    } catch {
      message.error('删除失败');
    }
  };

  const getRelativeTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const now = Date.now();
    const date = new Date(dateStr).getTime();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 30) return `${days}天前`;
    return new Date(dateStr).toLocaleDateString('zh-CN');
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Space>
          <Title level={4} style={{ margin: 0 }}>通知中心</Title>
          {unreadCount > 0 && (
            <Badge count={unreadCount} style={{ backgroundColor: '#1677ff' }} />
          )}
        </Space>
        <Space>
          {unreadCount > 0 && (
            <Button icon={<CheckCircleOutlined />} onClick={handleMarkAllAsRead}>
              全部已读
            </Button>
          )}
        </Space>
      </div>

      <Spin spinning={loading}>
        {notifications.length === 0 ? (
          <Empty description="暂无通知" />
        ) : (
          <List
            dataSource={notifications}
            renderItem={(item) => {
              const config = typeConfig[item.type] || typeConfig.system;
              return (
                <List.Item
                  style={{
                    background: item.is_read ? 'transparent' : '#f6f8ff',
                    padding: '16px 24px',
                    borderRadius: 8,
                    marginBottom: 8,
                    border: item.is_read ? '1px solid #f0f0f0' : '1px solid #d6e4ff',
                  }}
                  actions={[
                    !item.is_read && (
                      <Button
                        key="read"
                        type="text"
                        size="small"
                        icon={<CheckCircleOutlined />}
                        onClick={() => handleMarkAsRead(item.id)}
                      >
                        标记已读
                      </Button>
                    ),
                    <Popconfirm
                      key="delete"
                      title="确定删除此通知？"
                      onConfirm={() => handleDelete(item.id)}
                    >
                      <Button type="text" size="small" danger icon={<DeleteOutlined />}>
                        删除
                      </Button>
                    </Popconfirm>,
                  ].filter(Boolean)}
                >
                  <List.Item.Meta
                    avatar={
                      <Tag
                        color={config.color}
                        style={{ borderRadius: 12, padding: '2px 12px', margin: 0 }}
                      >
                        {config.icon} {config.label}
                      </Tag>
                    }
                    title={
                      <Space>
                        <Text strong={!item.is_read}>{item.title}</Text>
                        {!item.is_read && (
                          <Badge dot color="#1677ff" />
                        )}
                      </Space>
                    }
                    description={
                      <div>
                        <Text type="secondary">{item.content}</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {getRelativeTime(item.created_at)}
                        </Text>
                      </div>
                    }
                  />
                </List.Item>
              );
            }}
            pagination={
              total > pageSize
                ? {
                    current: page,
                    pageSize,
                    total,
                    onChange: (p) => setPage(p),
                    showSizeChanger: false,
                  }
                : false
            }
          />
        )}
      </Spin>
    </div>
  );
};

export default NotificationsPage;
