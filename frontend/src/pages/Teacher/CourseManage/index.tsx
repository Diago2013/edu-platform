import React, { useEffect, useState } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, InputNumber,
  Space, Tag, message, Popconfirm, Typography, Switch,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { courseApi } from '@/api/courses';
import { teacherApi } from '@/api/teacher';

const { Title } = Typography;

const CourseManagePage: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [form] = Form.useForm();

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await teacherApi.getCourses();
      setCourses(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCourses(); }, []);

  const handleCreate = () => {
    setEditingCourse(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingCourse(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    try {
      if (editingCourse) {
        await courseApi.update(editingCourse.id, values);
        message.success('课程已更新');
      } else {
        await courseApi.create(values);
        message.success('课程已创建');
      }
      setModalOpen(false);
      loadCourses();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await courseApi.delete(id);
      message.success('课程已删除');
      loadCourses();
    } catch {
      message.error('删除失败');
    }
  };

  const handlePublish = async (id: string, currentStatus: string) => {
    try {
      if (currentStatus === 'published') {
        await courseApi.update(id, { status: 'draft' });
      } else {
        await courseApi.publish(id);
      }
      message.success('状态已更新');
      loadCourses();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '操作失败');
    }
  };

  const columns = [
    {
      title: '课程名称',
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'published' ? 'green' : status === 'draft' ? 'orange' : 'default'}>
          {status === 'published' ? '已发布' : status === 'draft' ? '草稿' : status}
        </Tag>
      ),
    },
    {
      title: '课时',
      dataIndex: 'total_lessons',
      key: 'total_lessons',
      width: 80,
    },
    {
      title: '学生数',
      dataIndex: 'total_students',
      key: 'total_students',
      width: 80,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v: string) => v ? new Date(v).toLocaleDateString() : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type={record.status === 'published' ? 'default' : 'primary'}
            size="small"
            onClick={() => handlePublish(record.id, record.status)}
          >
            {record.status === 'published' ? '下架' : '发布'}
          </Button>
          <Button icon={<EditOutlined />} size="small" onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>课程管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          创建课程
        </Button>
      </div>

      <Card>
        <Table
          dataSource={courses}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title={editingCourse ? '编辑课程' : '创建课程'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="课程名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="课程描述">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item name="price" label="价格（0为免费）">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_free" label="是否免费" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="cover_url" label="封面URL">
            <Input placeholder="可选" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CourseManagePage;
