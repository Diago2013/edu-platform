import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card, List, Tag, Button, Typography, Spin, Empty, Space, Modal, Form, Input,
  message, Descriptions, Divider, Result,
} from 'antd';
import {
  FileTextOutlined, ClockCircleOutlined, CheckCircleOutlined,
  CloseCircleOutlined, RollbackOutlined,
} from '@ant-design/icons';
import { assignmentApi } from '@/api/assignments';
import { useAuthStore } from '@/stores/authStore';
import type { Assignment } from '@/types';

const { Title, Text, Paragraph } = Typography;

const AssignmentsPage: React.FC = () => {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const loadAssignments = async () => {
    setLoading(true);
    try {
      const res = await assignmentApi.list();
      setAssignments(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      message.error('加载作业列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  const viewDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await assignmentApi.get(id);
      setSelectedAssignment(res.data);
    } catch {
      message.error('加载作业详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedAssignment) return;
    const values = await form.validateFields();
    setSubmitting(true);
    try {
      await assignmentApi.submit(selectedAssignment.id, values);
      message.success('作业提交成功');
      setSubmitModalOpen(false);
      form.resetFields();
      viewDetail(selectedAssignment.id);
      loadAssignments();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusTag = (status?: string, score?: number) => {
    if (!status) return <Tag>未提交</Tag>;
    if (status === 'submitted') return <Tag color="blue">已提交</Tag>;
    if (status === 'graded') {
      return (
        <Tag color={score !== undefined && score >= 60 ? 'green' : 'red'}>
          {score !== undefined ? `${score}分` : '已批改'}
        </Tag>
      );
    }
    return <Tag>{status}</Tag>;
  };

  if (selectedAssignment) {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <Button
          icon={<RollbackOutlined />}
          onClick={() => setSelectedAssignment(null)}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>

        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
        ) : (
          <Card>
            <Title level={3}>{selectedAssignment.title}</Title>
            <Descriptions column={2} size="small">
              <Descriptions.Item label="满分">{selectedAssignment.max_score}</Descriptions.Item>
              <Descriptions.Item label="截止时间">
                {selectedAssignment.due_date
                  ? new Date(selectedAssignment.due_date).toLocaleString('zh-CN')
                  : '无截止时间'}
              </Descriptions.Item>
            </Descriptions>

            <Divider />
            <Title level={5}>作业描述</Title>
            <Paragraph>{selectedAssignment.description || '暂无描述'}</Paragraph>

            <Divider />

            {user?.role === 'student' && (
              <>
                {selectedAssignment.my_submission ? (
                  <Card title="我的提交" size="small" style={{ marginBottom: 16 }}>
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="状态">
                        {getStatusTag(
                          selectedAssignment.my_submission.status,
                          selectedAssignment.my_submission.score
                        )}
                      </Descriptions.Item>
                      <Descriptions.Item label="提交内容">
                        {selectedAssignment.my_submission.content || '-'}
                      </Descriptions.Item>
                      <Descriptions.Item label="提交时间">
                        {selectedAssignment.my_submission.submitted_at
                          ? new Date(selectedAssignment.my_submission.submitted_at).toLocaleString('zh-CN')
                          : '-'}
                      </Descriptions.Item>
                      {selectedAssignment.my_submission.score !== null && (
                        <Descriptions.Item label="得分">
                          <Text strong style={{ fontSize: 18, color: '#1890ff' }}>
                            {selectedAssignment.my_submission.score}
                          </Text>
                        </Descriptions.Item>
                      )}
                      {selectedAssignment.my_submission.feedback && (
                        <Descriptions.Item label="教师评语">
                          {selectedAssignment.my_submission.feedback}
                        </Descriptions.Item>
                      )}
                    </Descriptions>
                    {selectedAssignment.my_submission.status === 'submitted' && (
                      <Button
                        type="primary"
                        onClick={() => {
                          form.setFieldsValue({
                            content: selectedAssignment.my_submission.content,
                            file_url: selectedAssignment.my_submission.file_url,
                          });
                          setSubmitModalOpen(true);
                        }}
                      >
                        修改提交
                      </Button>
                    )}
                  </Card>
                ) : (
                  <Button type="primary" size="large" onClick={() => setSubmitModalOpen(true)}>
                    提交作业
                  </Button>
                )}
              </>
            )}
          </Card>
        )}

        <Modal
          title="提交作业"
          open={submitModalOpen}
          onOk={handleSubmit}
          onCancel={() => setSubmitModalOpen(false)}
          confirmLoading={submitting}
        >
          <Form form={form} layout="vertical">
            <Form.Item name="content" label="作业内容">
              <Input.TextArea rows={6} placeholder="输入作业内容..." />
            </Form.Item>
            <Form.Item name="file_url" label="附件链接">
              <Input placeholder="可选，上传文件后的URL" />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Title level={3}>我的作业</Title>
      <Card>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
        ) : assignments.length === 0 ? (
          <Empty description="暂无作业" />
        ) : (
          <List
            dataSource={assignments}
            renderItem={(item: any) => (
              <List.Item
                actions={[
                  <Button type="link" onClick={() => viewDetail(item.id)}>
                    查看详情
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={<FileTextOutlined style={{ fontSize: 24, color: '#1890ff' }} />}
                  title={
                    <Space>
                      {item.title}
                      {getStatusTag(item.my_status, item.my_score)}
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size={0}>
                      <Text type="secondary">
                        满分：{item.max_score} | 截止：{item.due_date
                          ? new Date(item.due_date).toLocaleString('zh-CN')
                          : '无截止时间'}
                      </Text>
                      {item.description && (
                        <Text type="secondary" ellipsis>{item.description}</Text>
                      )}
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
};

export default AssignmentsPage;
