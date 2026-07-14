import React, { useEffect, useState } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, InputNumber,
  Space, Tag, message, Popconfirm, Typography, Select, Divider,
  DatePicker,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { examApi } from '@/api/exams';
import { teacherApi } from '@/api/teacher';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const ExamManagePage: React.FC = () => {
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<any>(null);
  const [currentExamId, setCurrentExamId] = useState<string>('');
  const [currentQuestions, setCurrentQuestions] = useState<any[]>([]);
  const [form] = Form.useForm();
  const [questionForm] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    try {
      const [examRes, courseRes] = await Promise.all([
        examApi.list(),
        teacherApi.getCourses(),
      ]);
      setExams(Array.isArray(examRes.data) ? examRes.data : []);
      setCourses(Array.isArray(courseRes.data) ? courseRes.data : []);
    } catch {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = () => {
    setEditingExam(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingExam(record);
    form.setFieldsValue({
      ...record,
      timeRange: record.start_time && record.end_time
        ? [dayjs(record.start_time), dayjs(record.end_time)]
        : undefined,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const data: any = { ...values };
    if (data.timeRange) {
      data.start_time = data.timeRange[0].toISOString();
      data.end_time = data.timeRange[1].toISOString();
    }
    delete data.timeRange;

    try {
      if (editingExam) {
        await examApi.update(editingExam.id, data);
        message.success('考试已更新');
      } else {
        await examApi.create(data);
        message.success('考试已创建');
      }
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await examApi.delete(id);
      message.success('考试已删除');
      loadData();
    } catch {
      message.error('删除失败');
    }
  };

  const manageQuestions = async (exam: any) => {
    setCurrentExamId(exam.id);
    try {
      const res = await examApi.get(exam.id);
      setCurrentQuestions(res.data.questions || []);
      setQuestionModalOpen(true);
    } catch {
      message.error('加载题目失败');
    }
  };

  const handleAddQuestion = async () => {
    const values = await questionForm.validateFields();
    try {
      await examApi.addQuestion(currentExamId, values);
      message.success('题目已添加');
      questionForm.resetFields();
      // Refresh questions
      const res = await examApi.get(currentExamId);
      setCurrentQuestions(res.data.questions || []);
    } catch (err: any) {
      message.error(err.response?.data?.detail || '添加失败');
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    try {
      await examApi.deleteQuestion(questionId);
      message.success('题目已删除');
      const res = await examApi.get(currentExamId);
      setCurrentQuestions(res.data.questions || []);
    } catch {
      message.error('删除失败');
    }
  };

  const columns = [
    {
      title: '考试名称',
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: '总分',
      dataIndex: 'total_score',
      key: 'total_score',
      width: 80,
    },
    {
      title: '及格分',
      dataIndex: 'pass_score',
      key: 'pass_score',
      width: 80,
    },
    {
      title: '时长(分钟)',
      dataIndex: 'duration',
      key: 'duration',
      width: 100,
      render: (v: number | null) => v ?? '不限时',
    },
    {
      title: '开始时间',
      dataIndex: 'start_time',
      key: 'start_time',
      render: (v: string) => v ? new Date(v).toLocaleDateString('zh-CN') : '随时',
    },
    {
      title: '结束时间',
      dataIndex: 'end_time',
      key: 'end_time',
      render: (v: string) => v ? new Date(v).toLocaleDateString('zh-CN') : '不限',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v: string) => v ? new Date(v).toLocaleDateString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      render: (_: any, record: any) => (
        <Space>
          <Button icon={<FileTextOutlined />} size="small" onClick={() => manageQuestions(record)}>
            题目管理
          </Button>
          <Button icon={<EditOutlined />} size="small" onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const questionColumns = [
    {
      title: '序号',
      key: 'index',
      width: 60,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: '题目类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => {
        const typeMap: Record<string, string> = {
          choice: '单选题',
          multiple: '多选题',
          judge: '判断题',
          fill: '填空题',
          essay: '问答题',
        };
        return <Tag>{typeMap[type] || type}</Tag>;
      },
    },
    {
      title: '题目标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '分数',
      dataIndex: 'score',
      key: 'score',
      width: 60,
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: any) => (
        <Popconfirm title="确定删除该题目？" onConfirm={() => handleDeleteQuestion(record.id)}>
          <Button icon={<DeleteOutlined />} size="small" danger />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>考试管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          创建考试
        </Button>
      </div>

      <Card>
        <Table
          dataSource={exams}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      {/* 创建/编辑考试弹窗 */}
      <Modal
        title={editingExam ? '编辑考试' : '创建考试'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        width={640}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="course_id"
            label="所属课程"
            rules={[{ required: true, message: '请选择课程' }]}
          >
            <Select
              placeholder="选择课程"
              options={courses.map((c: any) => ({ label: c.title, value: c.id }))}
            />
          </Form.Item>
          <Form.Item
            name="title"
            label="考试名称"
            rules={[{ required: true, message: '请输入考试名称' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="description" label="考试说明">
            <TextArea rows={3} />
          </Form.Item>
          <Space style={{ width: '100%' }}>
            <Form.Item name="total_score" label="总分">
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="pass_score" label="及格分">
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="duration" label="时长(分钟)">
              <InputNumber min={0} placeholder="不限时留空" />
            </Form.Item>
          </Space>
          <Form.Item name="timeRange" label="考试时间范围">
            <RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 题目管理弹窗 */}
      <Modal
        title="题目管理"
        open={questionModalOpen}
        onCancel={() => setQuestionModalOpen(false)}
        footer={null}
        width={800}
      >
        <Table
          dataSource={currentQuestions}
          columns={questionColumns}
          rowKey="id"
          pagination={false}
          size="small"
          style={{ marginBottom: 16 }}
        />

        <Divider>添加题目</Divider>

        <Form form={questionForm} layout="inline" style={{ flexWrap: 'wrap', gap: 8 }}>
          <Form.Item
            name="type"
            label="类型"
            rules={[{ required: true }]}
            style={{ width: 120 }}
          >
            <Select
              options={[
                { label: '单选题', value: 'choice' },
                { label: '多选题', value: 'multiple' },
                { label: '判断题', value: 'judge' },
                { label: '填空题', value: 'fill' },
                { label: '问答题', value: 'essay' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="title"
            label="题目"
            rules={[{ required: true }]}
            style={{ width: 300 }}
          >
            <Input placeholder="题目标题" />
          </Form.Item>
          <Form.Item name="score" label="分数">
            <InputNumber min={0} />
          </Form.Item>
          <Form.Item name="answer" label="答案">
            <Input placeholder="正确选项/答案" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" onClick={handleAddQuestion}>
              添加
            </Button>
          </Form.Item>
        </Form>

        <Form.Item
          name="options"
          label="选项（JSON格式，单选题用）"
          style={{ margin: '8px 0 0' }}
        >
          <Input.TextArea
            rows={2}
            placeholder='例如：["选项A","选项B","选项C","选项D"]'
          />
        </Form.Item>
      </Modal>
    </div>
  );
};

export default ExamManagePage;
