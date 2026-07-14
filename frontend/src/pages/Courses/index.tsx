import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Input, Spin, Typography, Space, Tag, Empty } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { courseApi } from '@/api/courses';
import type { Course } from '@/types';

const { Title, Paragraph } = Typography;

const CoursesPage: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async (keyword?: string) => {
    setLoading(true);
    try {
      const params: any = {};
      if (keyword) params.search = keyword;
      const res = await courseApi.list(params);
      setCourses(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    loadCourses(value || undefined);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>课程中心</Title>
        <Input.Search
          placeholder="搜索课程"
          prefix={<SearchOutlined />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onSearch={handleSearch}
          style={{ width: 300 }}
          allowClear
        />
      </div>

      <Spin spinning={loading}>
        {courses.length === 0 ? (
          <Empty description="暂无课程" />
        ) : (
          <Row gutter={[16, 16]}>
            {courses.map((course) => (
              <Col xs={24} sm={12} md={8} lg={6} key={course.id}>
                <Card
                  hoverable
                  cover={
                    <div style={{
                      height: 140,
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: 28,
                      fontWeight: 'bold',
                    }}>
                      {course.title.slice(0, 2)}
                    </div>
                  }
                  onClick={() => navigate(`/courses/${course.id}`)}
                >
                  <Card.Meta
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: 180,
                        }}>{course.title}</span>
                        {course.is_free && <Tag color="green">免费</Tag>}
                      </div>
                    }
                    description={
                      <div>
                        <Paragraph ellipsis={{ rows: 2 }} type="secondary">
                          {course.description || '暂无描述'}
                        </Paragraph>
                        <Space>
                          <span>👨‍🏫 {course.teacher_name || '未知'}</span>
                          <span>📚 {course.total_lessons}课时</span>
                        </Space>
                        <div style={{ marginTop: 8 }}>
                          {!course.is_free && (
                            <span style={{ color: '#f5222d', fontWeight: 'bold', fontSize: 16 }}>
                              ¥{course.price}
                            </span>
                          )}
                        </div>
                      </div>
                    }
                  />
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Spin>
    </div>
  );
};

export default CoursesPage;
