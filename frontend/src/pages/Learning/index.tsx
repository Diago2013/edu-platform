import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Card, Typography, Spin, Button, Progress, message, Space } from 'antd';
import { ArrowLeftOutlined, PlayCircleOutlined, PauseCircleOutlined } from '@ant-design/icons';
import { courseApi } from '@/api/courses';
import type { Course, Lesson } from '@/types';

const { Title, Paragraph } = Typography;

const LearningPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('courseId');
  const [course, setCourse] = useState<Course | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (courseId) {
      courseApi.get(courseId).then((res) => {
        setCourse(res.data);
        // 找到当前课时
        for (const ch of res.data.chapters || []) {
          for (const l of ch.lessons || []) {
            if (l.id === lessonId) {
              setLesson(l);
              break;
            }
          }
        }
      }).finally(() => setLoading(false));
    }
  }, [courseId, lessonId]);

  // 模拟播放进度更新
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsPlaying(false);
          // 标记完成
          if (lessonId) {
            courseApi.updateProgress({
              lesson_id: lessonId,
              progress: 100,
              completed: true,
            }).catch(() => {});
          }
          return 100;
        }
        const newProgress = Math.min(prev + 5, 100);

        // 同步进度到后端
        if (lessonId && newProgress % 20 === 0) {
          courseApi.updateProgress({
            lesson_id: lessonId,
            progress: newProgress,
          }).catch(() => {});
        }

        return newProgress;
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [isPlaying, lessonId]);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!lesson) return <div>课时不存在</div>;

  return (
    <div>
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => window.history.back()}
        style={{ marginBottom: 16 }}
      >
        返回
      </Button>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {/* 视频播放区域 */}
        <div style={{ flex: 1, minWidth: 300 }}>
          <Card>
            <div style={{
              width: '100%',
              aspectRatio: '16/9',
              background: '#000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 8,
              marginBottom: 16,
            }}>
              {lesson.video_url ? (
                <video
                  src={lesson.video_url}
                  style={{ width: '100%', height: '100%' }}
                  controls
                />
              ) : (
                <div style={{ textAlign: 'center', color: '#fff' }}>
                  <PlayCircleOutlined style={{ fontSize: 64, marginBottom: 16 }} />
                  <div>视频播放区域（演示模式）</div>
                </div>
              )}
            </div>

            <Title level={4}>{lesson.title}</Title>

            <Space style={{ marginBottom: 16 }}>
              <Button
                type="primary"
                icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? '暂停' : '开始学习'}
              </Button>
              <span>进度: {progress}%</span>
            </Space>

            <Progress percent={progress} status={progress === 100 ? 'success' : 'active'} />
          </Card>
        </div>

        {/* 课件/讲义 */}
        <div style={{ width: 320 }}>
          <Card title="课程讲义">
            {lesson.content ? (
              <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{lesson.content}</Paragraph>
            ) : (
              <Paragraph type="secondary">暂无讲义内容</Paragraph>
            )}
          </Card>

          {/* 其他课时列表 */}
          {course && (
            <Card title="课程目录" style={{ marginTop: 16 }}>
              {course.chapters?.map((chapter) => (
                <div key={chapter.id} style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 'bold', marginBottom: 8, color: '#555' }}>
                    {chapter.title}
                  </div>
                  {chapter.lessons?.map((l) => (
                    <div
                      key={l.id}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        borderRadius: 4,
                        background: l.id === lessonId ? '#e6f4ff' : 'transparent',
                        marginBottom: 4,
                      }}
                      onClick={() => {
                        window.location.href = `/learning/${l.id}?courseId=${course.id}`;
                      }}
                    >
                      <span style={{ fontSize: 13 }}>
                        {l.id === lessonId ? '▶ ' : '📺 '}
                        {l.title}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default LearningPage;
