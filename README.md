# 在线教育平台

## 技术栈
- 前端：React 18 + TypeScript + Vite + Ant Design
- 后端：Python FastAPI + SQLAlchemy + PostgreSQL
- 认证：JWT

## 快速启动

### 1. 启动数据库
```bash
# 需要安装 PostgreSQL 并创建数据库
createdb edu_platform
```

### 2. 启动后端
```bash
cd backend
pip install -r requirements.txt
python run.py
# 访问 http://localhost:8000/docs 查看 API 文档
```

### 3. 启动前端
```bash
cd frontend
npm install
npm run dev
# 访问 http://localhost:5173
```

### 4. 或者使用 Docker
```bash
docker compose up -d
```

## 项目结构
```
edu-platform/
├── backend/           # FastAPI 后端
│   ├── app/
│   │   ├── api/v1/   # API 路由
│   │   ├── core/     # 配置/安全/数据库
│   │   ├── models/   # 数据模型
│   │   ├── schemas/  # 验证模型
│   │   └── services/ # 业务逻辑
│   └── run.py
├── frontend/          # React 前端
│   └── src/
│       ├── api/      # API 调用
│       ├── pages/    # 页面
│       ├── stores/   # 状态管理
│       └── types/    # 类型定义
└── docker-compose.yml
```

## 功能模块
- ✅ 用户注册/登录（JWT）
- ✅ 课程管理（创建/编辑/发布/删除）
- ✅ 课程浏览/搜索
- ✅ 章节/课时管理
- ✅ 视频播放/学习进度
- ✅ 教师面板/数据统计
- ✅ 管理后台（用户/课程管理）
- ⏳ 作业系统
- ⏳ 考试系统
- ⏳ 讨论区
- ⏳ 订单/支付
- ⏳ 通知系统
