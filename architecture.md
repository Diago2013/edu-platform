# 在线教育平台 — 技术架构文档

## 1. 技术栈

| 层 | 技术 |
|---|------|
| 前端 | React 18 + TypeScript + Vite + Ant Design |
| 后端 | Python FastAPI + SQLAlchemy + Alembic |
| 数据库 | PostgreSQL |
| 认证 | JWT (python-jose + passlib) |
| 文件存储 | 云对象存储 (阿里OSS / 腾讯COS，预留接口) |
| 支付 | 微信支付 + 支付宝（预留接口） |
| 视频 | 云点播 / 对象存储 + 分片上传 |
| 部署 | Docker + Docker Compose |

---

## 2. 目录结构

### 2.1 整体

```
edu-platform/
├── backend/
│   ├── app/
│   │   ├── api/          # API 路由
│   │   ├── core/         # 配置、安全、数据库
│   │   ├── models/       # SQLAlchemy 模型
│   │   ├── schemas/      # Pydantic 验证模型
│   │   ├── services/     # 业务逻辑
│   │   └── utils/        # 工具函数
│   ├── alembic/          # 数据库迁移
│   ├── requirements.txt
│   └── main.py
├── frontend/
│   ├── src/
│   │   ├── api/          # API 调用层
│   │   ├── components/   # 公共组件
│   │   ├── pages/        # 页面
│   │   ├── stores/       # 状态管理 (Zustand)
│   │   ├── types/        # TypeScript 类型
│   │   └── utils/        # 工具函数
│   ├── package.json
│   └── vite.config.ts
└── docker-compose.yml
```

### 2.2 后端详细结构

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                   # FastAPI 入口
│   ├── api/
│   │   ├── __init__.py
│   │   ├── deps.py               # 依赖注入 (get_db, get_current_user)
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── auth.py           # 登录/注册
│   │       ├── users.py          # 用户管理
│   │       ├── courses.py        # 课程
│   │       ├── chapters.py       # 章节
│   │       ├── lessons.py        # 课时
│   │       ├── assignments.py    # 作业
│   │       ├── exams.py          # 考试
│   │       ├── discussions.py    # 讨论
│   │       ├── orders.py         # 订单
│   │       └── uploads.py        # 文件上传
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py             # 配置
│   │   ├── security.py           # JWT + 密码哈希
│   │   └── database.py           # 数据库连接
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── course.py
│   │   ├── assignment.py
│   │   ├── exam.py
│   │   ├── discussion.py
│   │   └── order.py
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── course.py
│   │   └── ...
│   └── services/
│       ├── __init__.py
│       ├── auth_service.py
│       ├── course_service.py
│       ├── payment_service.py   # 支付接口桩
│       └── storage_service.py   # 存储接口桩
├── alembic/
│   ├── versions/
│   └── env.py
├── requirements.txt
└── main.py
```

### 2.3 前端详细结构

```
frontend/
├── src/
│   ├── api/
│   │   ├── client.ts          # Axios 实例
│   │   ├── auth.ts
│   │   ├── courses.ts
│   │   ├── assignments.ts
│   │   ├── exams.ts
│   │   └── ...
│   ├── components/
│   │   ├── common/            # 按钮、输入框、表格等
│   │   └── layout/            # 导航栏、侧边栏、页脚
│   ├── pages/
│   │   ├── Home/
│   │   ├── Login/
│   │   ├── Courses/
│   │   ├── CourseDetail/
│   │   ├── Learning/          # 视频播放页
│   │   ├── Assignments/
│   │   ├── Exams/
│   │   ├── Teacher/
│   │   │   ├── Dashboard/
│   │   │   ├── CourseManage/
│   │   │   └── StudentManage/
│   │   └── Admin/
│   │       ├── Dashboard/
│   │       ├── UserManage/
│   │       └── SystemConfig/
│   ├── stores/
│   │   ├── authStore.ts
│   │   └── courseStore.ts
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       └── index.ts
├── package.json
└── vite.config.ts
```

---

## 3. 数据库表设计

### 3.1 用户系统

```sql
-- 用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nickname VARCHAR(50),
    avatar_url VARCHAR(255),
    role VARCHAR(20) NOT NULL DEFAULT 'student',  -- student / teacher / admin
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 用户学习记录
CREATE TABLE learning_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    lesson_id UUID REFERENCES lessons(id),
    progress DECIMAL(5,2) DEFAULT 0,  -- 0-100 百分比
    last_position INTEGER DEFAULT 0,  -- 视频播放位置（秒）
    completed BOOLEAN DEFAULT false,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 用户课程关系（选课/购买）
CREATE TABLE user_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    course_id UUID REFERENCES courses(id),
    enrolled_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP,
    is_completed BOOLEAN DEFAULT false
);
```

### 3.2 课程系统

```sql
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    parent_id UUID REFERENCES categories(id),
    sort_order INTEGER DEFAULT 0
);

CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    cover_url VARCHAR(255),
    teacher_id UUID REFERENCES users(id),
    category_id UUID REFERENCES categories(id),
    price DECIMAL(10,2) DEFAULT 0,
    is_free BOOLEAN DEFAULT false,
    status VARCHAR(20) DEFAULT 'draft',  -- draft / published / archived
    total_students INTEGER DEFAULT 0,
    total_lessons INTEGER DEFAULT 0,
    published_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    video_url VARCHAR(500),
    video_duration INTEGER DEFAULT 0,  -- 秒
    content TEXT,  -- 课件/讲义内容（Markdown）
    sort_order INTEGER DEFAULT 0,
    is_free BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### 3.3 作业系统

```sql
CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date TIMESTAMP,
    max_score DECIMAL(5,2) DEFAULT 100,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE assignment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE,
    student_id UUID REFERENCES users(id),
    content TEXT,
    file_url VARCHAR(500),
    score DECIMAL(5,2),
    feedback TEXT,
    submitted_at TIMESTAMP DEFAULT NOW(),
    graded_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'submitted'  -- submitted / graded / returned
);
```

### 3.4 考试系统

```sql
CREATE TABLE exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    duration INTEGER,  -- 考试时长（分钟）
    pass_score DECIMAL(5,2) DEFAULT 60,
    total_score DECIMAL(5,2) DEFAULT 100,
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES exams(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL,  -- single_choice / multiple_choice / true_false / fill_blank / essay
    title TEXT NOT NULL,
    options JSONB,  -- 选择题选项 [{label: 'A', content: 'xxx'}]
    answer TEXT,     -- 正确答案（选择题为"A"/"ABC"，填空题直接填）
    score DECIMAL(5,2) DEFAULT 5,
    sort_order INTEGER DEFAULT 0
);

CREATE TABLE exam_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID REFERENCES exams(id) ON DELETE CASCADE,
    student_id UUID REFERENCES users(id),
    score DECIMAL(5,2),
    total_score DECIMAL(5,2),
    answers JSONB,  -- [{question_id, answer, is_correct, score}]
    started_at TIMESTAMP,
    submitted_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'in_progress'  -- in_progress / submitted / graded
);
```

### 3.5 讨论系统

```sql
CREATE TABLE discussions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id),
    user_id UUID REFERENCES users(id),
    title VARCHAR(200),
    content TEXT NOT NULL,
    parent_id UUID REFERENCES discussions(id),  -- 回复链
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE discussion_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discussion_id UUID REFERENCES discussions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(discussion_id, user_id)
);
```

### 3.6 订单系统

```sql
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    course_id UUID REFERENCES courses(id),
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',  -- pending / paid / cancelled / refunded
    payment_method VARCHAR(20),  -- wechat / alipay
    payment_id VARCHAR(100),     -- 第三方支付流水号
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    type VARCHAR(30) NOT NULL,  -- assignment_remind / exam_start / reply / payment
    title VARCHAR(200) NOT NULL,
    content TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 4. API 设计

### 4.1 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/auth/register | 注册 |
| POST | /api/v1/auth/login | 登录 → 返回 JWT |
| POST | /api/v1/auth/refresh | 刷新 Token |
| GET | /api/v1/auth/me | 获取当前用户信息 |

### 4.2 用户

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/users/{id} | 获取用户信息 |
| PUT | /api/v1/users/{id} | 更新用户信息 |
| PUT | /api/v1/users/{id}/avatar | 更新头像 |

### 4.3 课程

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/courses | 课程列表（分页+筛选） |
| GET | /api/v1/courses/{id} | 课程详情（含章节列表） |
| POST | /api/v1/courses | 创建课程（教师） |
| PUT | /api/v1/courses/{id} | 更新课程（教师） |
| DELETE | /api/v1/courses/{id} | 删除课程（教师/管理员） |
| POST | /api/v1/courses/{id}/enroll | 选课/购买 |

### 4.4 章节与课时

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/courses/{id}/chapters | 获取章节列表 |
| POST | /api/v1/courses/{id}/chapters | 创建章节 |
| PUT | /api/v1/chapters/{id} | 更新章节 |
| DELETE | /api/v1/chapters/{id} | 删除章节 |
| POST | /api/v1/chapters/{id}/lessons | 创建课时 |
| PUT | /api/v1/lessons/{id} | 更新课时 |
| DELETE | /api/v1/lessons/{id} | 删除课时 |
| GET | /api/v1/lessons/{id} | 获取课时详情（含视频信息） |

### 4.5 学习记录

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/learning/progress | 更新学习进度 |
| GET | /api/v1/learning/courses | 我的课程（已选课程） |
| GET | /api/v1/learning/stats | 学习统计 |

### 4.6 作业

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/assignments | 作业列表 |
| GET | /api/v1/assignments/{id} | 作业详情 |
| POST | /api/v1/assignments | 创建作业（教师） |
| POST | /api/v1/assignments/{id}/submit | 提交作业（学生） |
| POST | /api/v1/assignments/{id}/grade | 批改作业（教师） |

### 4.7 考试

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/exams | 考试列表 |
| GET | /api/v1/exams/{id} | 考试详情（含题目） |
| POST | /api/v1/exams | 创建考试（教师） |
| POST | /api/v1/exams/{id}/start | 开始考试 |
| POST | /api/v1/exams/{id}/submit | 提交答卷 |
| GET | /api/v1/exams/{id}/result | 查看成绩 |

### 4.8 讨论

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/discussions?course_id=xx | 讨论列表 |
| POST | /api/v1/discussions | 发帖/回复 |
| DELETE | /api/v1/discussions/{id} | 删除 |
| POST | /api/v1/discussions/{id}/like | 点赞/取消 |

### 4.9 订单

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/orders | 创建订单 |
| GET | /api/v1/orders | 我的订单 |
| GET | /api/v1/orders/{id} | 订单详情 |
| POST | /api/v1/orders/{id}/pay | 发起支付（返回支付链接） |
| POST | /api/v1/orders/pay/callback | 支付回调 |

### 4.10 管理后台

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/admin/users | 用户列表 |
| PUT | /api/v1/admin/users/{id}/status | 禁用/启用用户 |
| GET | /api/v1/admin/courses?status=pending | 待审核课程 |
| PUT | /api/v1/admin/courses/{id}/status | 审核课程 |
| GET | /api/v1/admin/stats | 数据统计 |
| GET | /api/v1/admin/orders | 订单管理 |

---

## 5. 认证方案

### JWT 认证流程

```
1. 用户登录 → POST /api/v1/auth/login
2. 后端验证用户名密码 → 返回 access_token + refresh_token
3. 前端将 token 存入 localStorage，后续请求在 Authorization header 中携带
4. 后端中间件验证 JWT → 从 token 中解析用户 ID + 角色
5. access_token 过期（24h）→ 用 refresh_token 刷新（7天有效期）
```

```python
# 核心数据结构
class TokenPayload(BaseModel):
    sub: str  # user_id
    role: str  # student / teacher / admin
    exp: int

# 角色权限装饰器
def require_role(role: str):
    """验证用户角色"""
    pass
```

---

## 6. 分批次开发计划

### 第1批：基础设施 + 用户系统 + 课程中心（基础CRUD）
- 后端：FastAPI 项目骨架、数据库连接、用户模型 + API、课程/章节/课时模型 + API
- 前端：项目骨架、路由、登录注册页、课程列表/详情页、教师课程管理页
- 目标：用户可以注册登录、浏览课程、教师可以创建课程

### 第2批：视频播放 + 学习记录
- 后端：学习记录 API、视频上传接口桩
- 前端：视频播放页、学习进度跟踪
- 目标：学生可以看课、进度被记录

### 第3批：作业 + 考试系统
- 后端：作业/考试模型 + API、自动评分（客观题）
- 前端：作业提交/批改页、考试答题页
- 目标：完整的学习评估流程

### 第4批：讨论 + 订单支付
- 后端：讨论 API、订单模型 + API、支付接口桩
- 前端：讨论区、购买课程、我的订单
- 目标：社区互动 + 商业闭环

### 第5批：管理后台 + 通知 + 优化
- 后端：管理员 API、通知系统、数据统计
- 前端：管理后台全部页面、通知中心
- 目标：平台运营能力完善

---

## 7. 前端路由设计

```
/                     → 首页
/login                → 登录
/register             → 注册
/courses              → 课程列表
/courses/:id          → 课程详情
/learning/:lessonId   → 视频播放/学习页

/teacher/dashboard    → 教师面板
/teacher/courses      → 课程管理
/teacher/courses/:id/lessons  → 课程内容管理
/teacher/assignments  → 作业批改
/teacher/students     → 学生管理

/admin/dashboard      → 管理后台首页
/admin/users          → 用户管理
/admin/courses        → 课程审核
/admin/orders         → 订单管理
/admin/stats          → 数据统计

/assignments          → 我的作业
/exams                → 我的考试
/orders               → 我的订单
/discussions          → 讨论区
/profile              → 个人中心
```
