const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');

const prisma = require('../utils/prisma');
const { signToken } = require('../utils/auth');

const router = express.Router();

const authSchema = z.object({
  username: z.string().min(3, '用户名至少 3 个字符').max(30, '用户名最多 30 个字符'),
  password: z.string().min(6, '密码至少 6 位').max(30, '密码最多 30 位')
});

router.post('/register', async (req, res, next) => {
  try {
    const data = authSchema.parse(req.body);

    const exists = await prisma.user.findUnique({ where: { username: data.username } });
    if (exists) {
      return res.status(409).json({ message: '用户名已存在，请更换。' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        username: data.username,
        password: passwordHash,
        role: 'user'
      }
    });

    const token = signToken({ userId: user.id, username: user.username, role: user.role });

    return res.status(201).json({
      message: '注册成功。',
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || '输入参数不合法。' });
    }
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = authSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { username: data.username } });
    if (!user) {
      return res.status(401).json({ message: '用户名或密码错误。' });
    }

    const matched = await bcrypt.compare(data.password, user.password);
    if (!matched) {
      return res.status(401).json({ message: '用户名或密码错误。' });
    }

    const token = signToken({ userId: user.id, username: user.username, role: user.role });

    return res.status(200).json({
      message: '登录成功。',
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || '输入参数不合法。' });
    }
    return next(error);
  }
});

module.exports = router;
