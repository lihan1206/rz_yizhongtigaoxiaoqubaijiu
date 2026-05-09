require('dotenv').config();

const express = require('express');
const cors = require('cors');

const logger = require('./utils/logger');
const prisma = require('./utils/prisma');
const authRoutes = require('./routes/auth');
const recordsRoutes = require('./routes/records');
const analysesRoutes = require('./routes/analyses');
const dashboardRoutes = require('./routes/dashboard');
const authMiddleware = require('./middlewares/auth');
const errorMiddleware = require('./middlewares/error');

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN,
    credentials: false
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ message: '服务运行正常。' });
});

app.use('/api/auth', authRoutes);
app.use('/api/records', authMiddleware, recordsRoutes);
app.use('/api/analyses', authMiddleware, analysesRoutes);
app.use('/api/dashboard', authMiddleware, dashboardRoutes);

app.use(errorMiddleware);

const port = Number(process.env.PORT || 8000);

async function start() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    app.listen(port, () => {
      logger.info({ message: '后端服务启动成功。', port });
    });
  } catch (error) {
    logger.error({ message: '后端服务启动失败。', error: error.message });
    process.exit(1);
  }
}

start();
