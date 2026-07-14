import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card, List, Tag, Button, Typography, Spin, Empty, Space, Modal, Radio, Checkbox,
  message, Descriptions, Divider, Result, Steps, Alert, Input, Form,
  RadioChangeEvent,
} from 'antd';
import {
  FileTextOutlined, ClockCircleOutlined, CheckCircleOutlined,
  CloseCircleOutlined, QuestionCircleOutlined, TrophyOutlined,
} from '@ant-design/icons';
import { examApi } from '@/api/exams';
import { useAuthStore } from '@/stores/authStore';
import type { Exam, ExamQuestion } from '@/types';

const { Title, Text, Paragraph } = Typography;

const ExamsPage: React.FC = () => {
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentExam, setCurrentExam] = useState<any>(null);
  const [examResult, setExamResult] = useState<any>(null);
  const [view, setView] = useState<'list' | 'detail' | 'taking' | 'result'>('list');
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const loadExams = async () => {
    setLoading(true);
    try {
      const res = await examApi.list();
      setExams(Array.isArray(res.data) ? res.data : []);
    } catch {
      message.error('加载考试列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  // Timer countdown
  useEffect(() => {
    if (view !== 'taking' || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, timeLeft]);

  const handleStartExam = async (examId: string) => {
    try {
      const res = await examApi.start(examId);
      setExamQuestions(res.data.questions);
      if (res.data.status === 'in_progress') {
        setAnswers({});
      }
      setView('taking');

      const exam = exams.find((e) => e.id === examId);
      if (exam?.duration) {
        setTimeLeft(exam.duration * 60);
      }
    } catch (err: any) {
      message.error(err.response?.data?.detail || '开始考试失败');
    }
  };

  const handleAnswerChange = (questionId: string, value: string, type: string) => {
    if (type === 'multiple') {
      const current = (answers[questionId] || '').split(',').filter(Boolean);
      const idx = current.indexOf(value);
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        current.push(value);
      }
      setAnswers((prev) => ({ ...prev, [questionId]: current.sort().join(',') }));
    } else {
      setAnswers((prev) => ({ ...prev, [questionId]: value }));
    }
  };

  const handleSubmitExam = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const examId = currentExam?.id || exams.find((e) => e.id)?.id;
      const answerList = Object.entries(answers).map(([question_id, answer]) => ({
        question_id,
        answer,
      }));
      const res = await examApi.submit(currentExam?.id || exams[0]?.id, { answers: answerList });
      setExamResult(res.data);
      setView('result');
      loadExams();
      message.success('考试已提交');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const viewResult = async (examId: string) => {
    try {
      const res = await examApi.getResult(examId);
      setExamResult(res.data);
      setView('result');
    } catch {
      message.error('加载成绩失败');
    }
  };

  const viewDetail = async (exam: any) => {
    setCurrentExam(exam);
    setView('detail');
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Render question based on type
  const renderQuestion = (q: ExamQuestion, index: number) => {
    const options = q.options as string[] | undefined;

    switch (q.type) {
      case 'choice':
        return (
          <Radio.Group
            value={answers[q.id] || ''}
            onChange={(e) => handleAnswerChange(q.id, e.target.value, 'choice')}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              {options?.map((opt: string, idx: number) => (
                <Radio key={idx} value={opt}>
                  {String.fromCharCode(65 + idx)}. {opt}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        );

      case 'multiple':
        return (
          <Checkbox.Group
            value={(answers[q.id] || '').split(',').filter(Boolean)}
            onChange={(values) => {
              setAnswers((prev) => ({ ...prev, [q.id]: [...values].sort().join(',') }));
            }}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              {options?.map((opt: string, idx: number) => (
                <Checkbox key={idx} value={opt}>
                  {String.fromCharCode(65 + idx)}. {opt}
                </Checkbox>
              ))}
            </Space>
          </Checkbox.Group>
        );

      case 'judge':
        return (
          <Radio.Group
            value={answers[q.id] || ''}
            onChange={(e) => handleAnswerChange(q.id, e.target.value, 'judge')}
          >
            <Space>
              <Radio value="true">正确</Radio>
              <Radio value="false">错误</Radio>
            </Space>
          </Radio.Group>
        );

      case 'fill':
        return (
          <Input
            value={answers[q.id] || ''}
            onChange={(e) => handleAnswerChange(q.id, e.target.value, 'fill')}
            placeholder="请输入答案..."
            style={{ maxWidth: 400 }}
          />
        );

      case 'essay':
        return (
          <Input.TextArea
            value={answers[q.id] || ''}
            onChange={(e) => handleAnswerChange(q.id, e.target.value, 'essay')}
            rows={4}
            placeholder="请在此作答..."
          />
        );

      default:
        return null;
    }
  };

  // ======== 考试结果视图 ========
  if (view === 'result' && examResult) {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <Button onClick={() => { setView('list'); setExamResult(null); }} style={{ marginBottom: 16 }}>
          返回列表
        </Button>

        <Result
          status={examResult.passed ? 'success' : 'error'}
          title={examResult.passed ? '恭喜通过！' : '未通过'}
          subTitle={`${examResult.exam_title || ''}`}
          extra={
            <div style={{ textAlign: 'center' }}>
              <Title level={2}>
                {examResult.score} / {examResult.total_score} 分
              </Title>
              {examResult.correct_count !== null && (
                <Text>
                  正确 {examResult.correct_count} / {examResult.total_count} 题
                </Text>
              )}
              <br />
              <Text type="secondary">
                提交时间：{examResult.submitted_at
                  ? new Date(examResult.submitted_at).toLocaleString('zh-CN')
                  : '-'}
              </Text>
            </div>
          }
        />

        {examResult.answers && (
          <Card title="答题详情" style={{ marginTop: 16 }}>
            {examResult.answers.map((item: any, idx: number) => (
              <div key={item.question_id} style={{ marginBottom: 16, padding: 12, borderBottom: '1px solid #f0f0f0' }}>
                <Space>
                  <Text strong>第{idx + 1}题</Text>
                  <Tag>{item.type === 'choice' ? '单选题' : item.type === 'multiple' ? '多选题' : item.type === 'judge' ? '判断题' : item.type === 'fill' ? '填空题' : '问答题'}</Tag>
                </Space>
                <div style={{ margin: '8px 0' }}>{item.title}</div>
                <div>你的答案：<Text>{item.your_answer || '未作答'}</Text></div>
                {item.correct_answer && (
                  <div>正确答案：<Text style={{ color: '#52c41a' }}>{item.correct_answer}</Text></div>
                )}
              </div>
            ))}
          </Card>
        )}
      </div>
    );
  }

  // ======== 考试答题视图 ========
  if (view === 'taking') {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Title level={3} style={{ margin: 0 }}>{currentExam?.title || '考试中'}</Title>
            {timeLeft > 0 && (
              <Space>
                <ClockCircleOutlined />
                <Text strong style={{ fontSize: 18, color: timeLeft < 300 ? 'red' : undefined }}>
                  {formatTime(timeLeft)}
                </Text>
              </Space>
            )}
          </div>

          <Divider />

          {examQuestions.map((q, idx) => (
            <div key={q.id} style={{ marginBottom: 24, padding: 16, background: '#fafafa', borderRadius: 8 }}>
              <Space style={{ marginBottom: 12 }}>
                <Text strong>第{idx + 1}题</Text>
                <Tag>{q.type === 'choice' ? '单选题' : q.type === 'multiple' ? '多选题' : q.type === 'judge' ? '判断题' : q.type === 'fill' ? '填空题' : '问答题'}</Tag>
                <Text type="secondary">({q.score}分)</Text>
              </Space>
              <div style={{ marginBottom: 12 }}>{q.title}</div>
              {renderQuestion(q, idx)}
            </div>
          ))}

          <Divider />

          <div style={{ textAlign: 'center' }}>
            <Button
              type="primary"
              size="large"
              onClick={handleSubmitExam}
              loading={submitting}
              danger
            >
              提交考试
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ======== 考试详情视图 ========
  if (view === 'detail' && currentExam) {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <Button onClick={() => { setView('list'); setCurrentExam(null); }} style={{ marginBottom: 16 }}>
          返回列表
        </Button>

        <Card>
          <Title level={3}>{currentExam.title}</Title>
          <Descriptions column={2} size="small">
            <Descriptions.Item label="总分">{currentExam.total_score}</Descriptions.Item>
            <Descriptions.Item label="及格分">{currentExam.pass_score}</Descriptions.Item>
            <Descriptions.Item label="考试时长">
              {currentExam.duration ? `${currentExam.duration} 分钟` : '不限时'}
            </Descriptions.Item>
            <Descriptions.Item label="考试时间">
              {currentExam.start_time
                ? new Date(currentExam.start_time).toLocaleString('zh-CN')
                : '随时开始'}
              {' ~ '}
              {currentExam.end_time
                ? new Date(currentExam.end_time).toLocaleString('zh-CN')
                : '不限'}
            </Descriptions.Item>
          </Descriptions>

          {currentExam.description && (
            <>
              <Divider />
              <Title level={5}>考试说明</Title>
              <Paragraph>{currentExam.description}</Paragraph>
            </>
          )}

          <Divider />

          {user?.role === 'student' && (
            <div style={{ textAlign: 'center' }}>
              {(!currentExam.my_result || currentExam.my_result.status === 'in_progress') ? (
                <Button
                  type="primary"
                  size="large"
                  icon={<QuestionCircleOutlined />}
                  onClick={() => handleStartExam(currentExam.id)}
                >
                  {currentExam.my_result?.status === 'in_progress' ? '继续考试' : '开始考试'}
                </Button>
              ) : (
                <Space direction="vertical" align="center">
                  <Result
                    status={currentExam.my_result.passed ? 'success' : 'error'}
                    title={`得分：${currentExam.my_result.score} / ${currentExam.my_result.total_score}`}
                    subTitle={currentExam.my_result.passed ? '已通过' : '未通过'}
                    extra={
                      <Button type="primary" onClick={() => viewResult(currentExam.id)}>
                        查看成绩详情
                      </Button>
                    }
                  />
                </Space>
              )}
            </div>
          )}
        </Card>
      </div>
    );
  }

  // ======== 考试列表视图 ========
  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Title level={3}>考试列表</Title>
      <Card>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
        ) : exams.length === 0 ? (
          <Empty description="暂无考试" />
        ) : (
          <List
            dataSource={exams}
            renderItem={(item: any) => (
              <List.Item
                actions={[
                  <Button type="link" onClick={() => viewDetail(item)}>
                    查看详情
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={<FileTextOutlined style={{ fontSize: 24, color: '#722ed1' }} />}
                  title={
                    <Space>
                      {item.title}
                      {item.my_status === 'completed' && (
                        <Tag color={item.my_score !== undefined && item.my_score >= item.pass_score ? 'green' : 'red'}>
                          {item.my_score !== undefined ? `${item.my_score}分` : '已完成'}
                        </Tag>
                      )}
                      {item.my_status === 'in_progress' && <Tag color="blue">进行中</Tag>}
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size={0}>
                      <Text type="secondary">
                        总分：{item.total_score} | 及格：{item.pass_score}
                        {item.duration ? ` | 时长：${item.duration}分钟` : ''}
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

export default ExamsPage;
