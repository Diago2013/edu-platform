import React, { useEffect, useState, useCallback } from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, Space, Badge, Popover, List, Typography, message } from 'antd';
import {
  HomeOutlined,
  BookOutlined,
  UserOutlined,
  LogoutOutlined,
  TeamOutlined,
  SettingOutlined,
  BarChartOutlined,
  FileTextOutlined,
  ShoppingCartOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { notificationApi } from '@/api/notifications';
import type { Notification } from '@/types';

const { Text } = Typography;

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationApi.getUnreadCount();
      setUnreadCount(res.data.count);
    } catch {
      // ignore
    }
  }, [user]);

  const fetchRecentNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationApi.list({ page: 1, page_size: 5 });
      setRecentNotifications(res.data.items);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  const handleBellClick = () => {
    setPopoverOpen(true);
    fetchRecentNotifications();
  };

  const handleMarkOneRead = async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      fetchRecentNotifications();
      fetchUnreadCount();
    } catch {
      message.error('操作失败');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const studentMenuItems = [
    { key: '/', icon: <HomeOutlined />, label: '首页' },
    { key: '/courses', icon: <BookOutlined />, label: '课程中心' },
    { key: '/my-courses', icon: <FileTextOutlined />, label: '我的课程' },
    { key: '/orders', icon: <ShoppingCartOutlined />, label: '我的订单' },
  ];

  const teacherMenuItems = [
    { key: '/', icon: <HomeOutlined />, label: '首页' },
    { key: '/teacher/dashboard', icon: <BarChartOutlined />, label: '教师面板' },
    { key: '/teacher/courses', icon: <BookOutlined />, label: '课程管理' },
  ];

  const adminMenuItems = [
    { key: '/admin/dashboard', icon: <BarChartOutlined />, label: '数据看板' },
    { key: '/admin/users', icon: <TeamOutlined />, label: '用户管理' },
    { key: '/admin/courses', icon: <BookOutlined />, label: '课程审核' },
    { key: '/admin/settings', icon: <SettingOutlined />, label: '系统配置' },
  ];

  const getMenuItems = () => {
    if (!user) return studentMenuItems;
    switch (user.role) {
      case 'admin': return adminMenuItems;
      case 'teacher': return [...teacherMenuItems, ...(location.pathname.startsWith('/admin') ? adminMenuItems : [])];
      default: return studentMenuItems;
    }
  };

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人中心' },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        style={{ background: '#fff' }}
      >
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          fontWeight: 'bold',
          color: '#1677ff',
          borderBottom: '1px solid #f0f0f0',
        }}>
          📚 育学在线
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={getMenuItems()}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header style={{
          background: '#fff',
          padding: '0 24px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          borderBottom: '1px solid #f0f0f0',
          gap: 16,
        }}>
          {user ? (
            <>
              {/* 通知铃铛 */}
              <Popover
                open={popoverOpen}
                onOpenChange={setPopoverOpen}
                trigger="click"
                placement="bottomRight"
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minWidth: 320 }}>
                    <span>通知</span>
                    <Button type="link" size="small" onClick={() => { navigate('/notifications'); setPopoverOpen(false); }}>
                      查看更多
                    </Button>
                  </div>
                }
                content={
                  <List
                    dataSource={recentNotifications}
                    locale={{ emptyText: '暂无通知' }}
                    renderItem={(item) => (
                      <List.Item
                        style={{
                          padding: '8px 0',
                          cursor: 'pointer',
                          background: item.is_read ? 'transparent' : '#f6f8ff',
                          borderRadius: 4,
                        }}
                        onClick={() => {
                          if (!item.is_read) {
                            handleMarkOneRead(item.id);
                          }
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Text
                            strong={!item.is_read}
                            ellipsis
                            style={{ fontSize: 13, display: 'block' }}
                          >
                            {item.title}
                          </Text>
                          <Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block' }}>
                            {item.content}
                          </Text>
                        </div>
                      </List.Item>
                    )}
                    style={{ maxHeight: 300, overflow: 'auto' }}
                  />
                }
              >
                <Badge count={unreadCount} size="small" style={{ cursor: 'pointer' }}>
                  <BellOutlined style={{ fontSize: 20, cursor: 'pointer' }} onClick={handleBellClick} />
                </Badge>
              </Popover>
              <Dropdown
                menu={{
                  items: userMenuItems,
                  onClick: ({ key }) => {
                    if (key === 'logout') handleLogout();
                    if (key === 'profile') navigate('/profile');
                  },
                }}
              >
                <Space style={{ cursor: 'pointer' }}>
                  <Avatar icon={<UserOutlined />} />
                  <span>{user.nickname || user.username}</span>
                </Space>
              </Dropdown>
            </>
          ) : (
            <Space>
              <Button type="primary" onClick={() => navigate('/login')}>登录</Button>
              <Button onClick={() => navigate('/register')}>注册</Button>
            </Space>
          )}
        </Header>
        <Content style={{ margin: 24 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
