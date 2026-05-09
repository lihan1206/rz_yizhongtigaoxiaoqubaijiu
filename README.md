# 一种提高小曲白酒四甲基吡嗪的方法平台

## 🛠 技术栈
- Frontend: React + Ant Design + Tailwind CSS + ECharts
- Backend: Node.js + Express + Prisma
- Database: PostgreSQL

## 🚀 启动指南 (How to Run)
1. 确保 Docker Desktop 已启动。
2. 在根目录执行：`docker compose up --build`
3. 等待容器启动完成。

## 🔗 服务地址 (Services)
- Frontend: http://localhost:3000
- Backend Swagger: 当前版本提供 REST API（无 Swagger 页面），可通过 http://localhost:8000/api/health 验证
- Database: localhost:5432 (user: postgres / pass: postgres)

## 🧪 测试账号
- Admin: admin / 123456

---

## 🐳 Docker 镜像源配置 (Docker Registry Configuration)

### 推荐配置（基于实际项目验证）

#### 1. Docker 镜像源
使用官方 Docker Hub 镜像：
- PostgreSQL: `postgres:15-alpine`
- Backend 构建镜像: `node:20-slim`
- Frontend 构建镜像: `node:20-slim`
- Frontend 运行镜像: `nginx:alpine`

#### 2. npm 依赖源
在前后端 Dockerfile 中使用：
`RUN npm config set registry https://registry.npmmirror.com`

#### 3. 前端构建加速规范
前后端均使用 `npm ci` 进行确定性安装，确保锁文件与容器内依赖一致。
