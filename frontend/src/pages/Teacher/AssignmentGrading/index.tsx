import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card, List, Tag, Button, Typography, Spin, Empty, Space,
  message, Descriptions, Divider, Modal, Input, InputNumber, Form,
  Select,
} from 'antd';
import {
  FileTextOutlined, CheckCircleOutlined, CloseCircleOutlined,
  EditOutlined, RollbackOutlined,
} from '@ant-design/icons';
import { assignmentApi } from '@/api/assignments';
import { teacherApi } from '@/api/teacher';
import type { Assignment, AssignmentSubmission } from '@/types';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const AssignmentGradingPage: React.FC = () => {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState<any>(null);
  const [gradeForm] = Form.useForm();
  const [courses, setCourses] = useState<any[]>([]);

  const navigate = useNavigate();

  const loadTeacherCourses = async () => {
    try {
      const res = await teacherApi.getCourses();
      setCourses(Array.isArray(res.data) ? res.data : []);
    } catch {
      // ignore
    }
  };

  const loadAssignments = async (courseId?: string) => {
    setLoading(true);
    try {
      const params: any = {};
      if (courseId) params.course_id = courseId;
      const res = await assignmentApi.list(params);
      setAssignments(Array.isArray(res.data) ? res.data : []);
    } catch {
      message.error('加载作业列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeacherCourses();
    loadAssignments();
  }, []);

  const viewSubmissions = async (assignmentId: string, assignment: any) => {
    setSelectedAssignment(assignment);
    setSubmissionsLoading(true);
    try {
      const res = await assignmentApi.getSubmissions(assignmentId);
      setSubmissions(Array.isArray(res.data) ? res.data : []);
    } catch {
      message.error('加载提交列表失败');
    } finally {
      setSubmissionsLoading(false);
    }
  };

  const openGradeModal = (submission: any) => {
    setGradingSubmission(submission);
    gradeForm.setFieldsValue({
      score: submission.score || undefined,
      feedback: submission.feedback || '',
    });
    setGradeModalOpen(true);
  };

  const handleGrade = async () => {
    if (!gradingSubmission) return;
    const values = await gradeForm.validateFields();
    try {
      await assignmentApi.gradeSubmission(gradingSubmission.id, values);
      message.success('批改成功');
      setGradeModalOpen(false);
      // Refresh submissions
      if (selectedAssignment) {
        viewSubmissions(selectedAssignment.id, selectedAssignment);
        loadAssignments();
      }
    } catch (err: any) {
      message.error(err.response?.data?.detail || '批改失败');
    }
  };

  const handleCourseChange = (courseId: string) => {
    loadAssignments(courseId);
  };

  if (selectedAssignment) {
    return (
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <Button
          icon={<RollbackOutlined />}
          onClick={() => setSelectedAssignment(null)}
          style={{ marginBottom: 16 }}
        >
          返回作业列表
        </Button>

        <Card title={selectedAssignment.title} style={{ marginBottom: 16 }}>
          <Descriptions column={3} size="small">
            <Descriptions.Item label="满分">{selectedAssignment.max_score}</Descriptions.Item>
            <Descriptions.Item label="提交人数">{submissions.length}</Descriptions.Item>
            <Descriptions.Item label="截止时间">
              {selectedAssignment.due_date
                ? new Date(selectedAssignment.due_date).toLocaleString('zh-CN')
                : '无'}
            </Descriptions.Item>
          </Descriptions>
        </Card>

        <Card title="学生提交列表">
          {submissionsLoading ? (
            <div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>
          ) : submissions.length === 0 ? (
            <Empty description="暂无学生提交" />
          ) : (
            <List
              dataSource={submissions}
              renderItem={(item: any) => (
                <List.Item
                  actions={[
                    <Button
                      type="primary"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => openGradeModal(item)}
                    >
                      {item.status === 'graded' ? '修改批改' : '批改'}
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    title={
                      <Space>
                        <Text strong>{item.student_name || '未知学生'}</Text>
                        {item.status === 'graded' ? (
                          <Tag color="green">
                            已批改 {item.score !== null ? `(${item.score}分)` : ''}
                          </Tag>
                        ) : (
                          <Tag color="blue">待批改</Tag>
                        )}
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size={0}>
                        <Text type="secondary">
                          提交时间：{item.submitted_at
                            ? new Date(item.submitted_at).toLocaleString('zh-CN')
                            : '-'}
                        </Text>
                        {item.content && (
                          <Text ellipsis style={{ maxWidth: 500 }}>内容：{item.content}</Text>
                        )}
                        {item.feedback && (
                          <Text type="secondary">评语：{item.feedback}</Text>
                        )}
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </Card>

        <Modal
          title={`批改 - ${gradingSubmission?.student_name || ''}`}
          open={gradeModalOpen}
          onOk={handleGrade}
          onCancel={() => setGradeModalOpen(false)}
        >
          {gradingSubmission?.content && (
            <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
              <Text strong>学生作答：</Text>
              <Paragraph style={{ marginTop: 8 }}>{gradingSubmission.content}</Paragraph>
            </div>
          )}

          <Form form={gradeForm} layout="vertical">
            <Form.Item
              name="score"
              label="分数"
              rules={[
                { required: true, message: '请输入分数' },
                {
                  type: 'number',
                  min: 0,
                  max: selectedAssignment?.max_score || 100,
                  message: `分数应在 0-${selectedAssignment?.max_score || 100} 之间`,
                },
              ]}
            >
              <InputNumber
                min={0}
                max={selectedAssignment?.max_score || 100}
                style={{ width: '100%' }}
                placeholder={`满分 ${selectedAssignment?.max_score || 100}`}
              />
            </Form.Item>
            <Form.Item name="feedback" label="评语">
              <TextArea rows={4} placeholder="输入评语（可选）" />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <Title level={3}>作业批改</Title>

      <Card>
        <Space style={{ marginBottom: 16 }}>
          <span>选择课程：</span>
          <Select
            allowClear
            placeholder="全部课程"
            style={{ width: 250 }}
            onChange={handleCourseChange}
            options={courses.map((c: any) => ({ label: c.title, value: c.id }))}
          />
        </Space>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
        ) : assignments.length === 0 ? (
          <Empty description="暂无作业，请先创建作业" />
        ) : (
          <List
            dataSource={assignments}
            renderItem={(item: any) => (
              <List.Item
                actions={[
                  <Button type="link" onClick={() => viewSubmissions(item.id, item)}>
                    查看提交 ({item.submission_count || 0})
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={<FileTextOutlined style={{ fontSize: 24, color: '#1890ff' }} />}
                  title={item.title}
                  description={
                    <Space direction="vertical" size={0}>
                      <Text type="secondary">
                        满分：{item.max_score} | 提交数：{item.submission_count || 0}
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

export default AssignmentGradingPage;
