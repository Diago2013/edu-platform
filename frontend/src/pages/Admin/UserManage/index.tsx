import React, { useEffect, useState } from 'react';
import { Card, Table, Button, Tag, Space, message, Select, Typography, Popconfirm } from 'antd';
import { adminApi } from '@/api/teacher';

const { Title } = Typography;

const AdminUserManage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string | undefined>();

  const loadUsers = () => {
    setLoading(true);
    adminApi.getUsers({ role: roleFilter }).then((res) => {
      setUsers(Array.isArray(res.data?.items) ? res.data.items : []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, [roleFilter]);

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    try {
      await adminApi.toggleUserStatus(userId, !currentStatus);
      message.success('状态已更新');
      loadUsers();
    } catch {
      message.error('操作失败');
    }
  };

  const columns = [
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
    { title: '邮箱', dataIndex: 'email', key: 'email' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => (
        <Tag color={role === 'admin' ? 'red' : role === 'teacher' ? 'blue' : 'green'}>
          {role === 'admin' ? '管理员' : role === 'teacher' ? '教师' : '学生'}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (active: boolean) => (
        <Tag color={active ? 'green' : 'red'}>{active ? '正常' : '已禁用'}</Tag>
      ),
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v: string) => v ? new Date(v).toLocaleDateString() : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Popconfirm
          title={record.is_active ? '确定禁用该用户？' : '确定启用该用户？'}
          onConfirm={() => handleToggleStatus(record.id, record.is_active)}
        >
          <Button size="small" danger={record.is_active}>
            {record.is_active ? '禁用' : '启用'}
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>用户管理</Title>
        <Select
          style={{ width: 120 }}
          placeholder="筛选角色"
          allowClear
          onChange={(value) => setRoleFilter(value)}
          options={[
            { label: '全部', value: undefined },
            { label: '学生', value: 'student' },
            { label: '教师', value: 'teacher' },
            { label: '管理员', value: 'admin' },
          ]}
        />
      </div>
      <Card>
        <Table dataSource={users} columns={columns} rowKey="id" loading={loading} />
      </Card>
    </div>
  );
};

export default AdminUserManage;
