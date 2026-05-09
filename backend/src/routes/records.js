const express = require('express');
const { z } = require('zod');

const prisma = require('../utils/prisma');

const router = express.Router();

const recordSchema = z.object({
  name: z.string().min(2, '工艺名称至少 2 个字符').max(100, '工艺名称最多 100 个字符'),
  temperature: z.number().min(10, '温度不能低于 10℃').max(60, '温度不能高于 60℃'),
  humidity: z.number().min(20, '湿度不能低于 20%').max(100, '湿度不能高于 100%'),
  durationDays: z.number().int().min(1, '发酵天数至少 1 天').max(120, '发酵天数不能超过 120 天'),
  starterType: z.string().min(1, '请选择小曲类型').max(50, '小曲类型过长'),
  sugarLevel: z.number().min(0, '糖度不能为负数').max(40, '糖度不能超过 40'),
  phValue: z.number().min(0, 'pH 不能为负数').max(14, 'pH 最大为 14'),
  notes: z.string().max(500, '备注最多 500 字').optional().nullable()
});

router.get('/', async (req, res, next) => {
  try {
    const records = await prisma.fermentationRecord.findMany({
      where: req.user.role === 'admin' ? {} : { userId: req.user.userId },
      include: {
        user: { select: { username: true } },
        analyses: {
          orderBy: { analysisDate: 'desc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.status(200).json(records);
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const payload = recordSchema.parse(req.body);

    const created = await prisma.fermentationRecord.create({
      data: {
        ...payload,
        userId: req.user.userId,
        notes: payload.notes || null
      }
    });

    return res.status(201).json({ message: '发酵工艺已创建。', data: created });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || '输入参数不合法。' });
    }
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const recordId = Number(req.params.id);
    const payload = recordSchema.parse(req.body);

    const existing = await prisma.fermentationRecord.findUnique({ where: { id: recordId } });
    if (!existing) {
      return res.status(404).json({ message: '发酵工艺不存在。' });
    }
    if (req.user.role !== 'admin' && existing.userId !== req.user.userId) {
      return res.status(403).json({ message: '无权修改该发酵工艺。' });
    }

    const updated = await prisma.fermentationRecord.update({
      where: { id: recordId },
      data: {
        ...payload,
        notes: payload.notes || null
      }
    });

    return res.status(200).json({ message: '发酵工艺已更新。', data: updated });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || '输入参数不合法。' });
    }
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const recordId = Number(req.params.id);
    const existing = await prisma.fermentationRecord.findUnique({ where: { id: recordId } });

    if (!existing) {
      return res.status(404).json({ message: '发酵工艺不存在。' });
    }
    if (req.user.role !== 'admin' && existing.userId !== req.user.userId) {
      return res.status(403).json({ message: '无权删除该发酵工艺。' });
    }

    await prisma.fermentationRecord.delete({ where: { id: recordId } });
    return res.status(200).json({ message: '发酵工艺已删除。' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
