const express = require('express');
const { z } = require('zod');

const prisma = require('../utils/prisma');

const router = express.Router();

const analysisSchema = z.object({
  recordId: z.number().int().positive('请先选择发酵工艺'),
  tmpConcentration: z.number().min(0, 'TMP 含量不能为负数').max(9999, 'TMP 含量超过合理范围'),
  analysisDate: z.string().min(1, '请选择检测日期'),
  method: z.string().min(2, '检测方法至少 2 个字符').max(50, '检测方法过长'),
  notes: z.string().max(500, '备注最多 500 字').optional().nullable()
});

async function canAccessRecord(recordId, user) {
  const record = await prisma.fermentationRecord.findUnique({ where: { id: recordId } });
  if (!record) {
    return { ok: false, reason: '发酵工艺不存在。' };
  }
  if (user.role !== 'admin' && record.userId !== user.userId) {
    return { ok: false, reason: '无权访问该发酵工艺。' };
  }
  return { ok: true, record };
}

router.get('/', async (req, res, next) => {
  try {
    const analyses = await prisma.tmpAnalysis.findMany({
      where:
        req.user.role === 'admin'
          ? {}
          : {
              record: {
                userId: req.user.userId
              }
            },
      include: {
        record: {
          select: {
            id: true,
            name: true,
            starterType: true,
            temperature: true,
            durationDays: true
          }
        }
      },
      orderBy: [{ analysisDate: 'desc' }, { id: 'desc' }]
    });

    return res.status(200).json(analyses);
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const payload = analysisSchema.parse(req.body);
    const access = await canAccessRecord(payload.recordId, req.user);

    if (!access.ok) {
      return res.status(403).json({ message: access.reason });
    }

    const created = await prisma.tmpAnalysis.create({
      data: {
        recordId: payload.recordId,
        tmpConcentration: payload.tmpConcentration,
        analysisDate: new Date(payload.analysisDate),
        method: payload.method,
        notes: payload.notes || null
      }
    });

    return res.status(201).json({ message: 'TMP 检测数据已录入。', data: created });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || '输入参数不合法。' });
    }
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const analysisId = Number(req.params.id);
    const payload = analysisSchema.parse(req.body);

    const existing = await prisma.tmpAnalysis.findUnique({
      where: { id: analysisId },
      include: { record: true }
    });

    if (!existing) {
      return res.status(404).json({ message: 'TMP 检测数据不存在。' });
    }

    const access = await canAccessRecord(existing.recordId, req.user);
    if (!access.ok) {
      return res.status(403).json({ message: access.reason });
    }

    const targetAccess = await canAccessRecord(payload.recordId, req.user);
    if (!targetAccess.ok) {
      return res.status(403).json({ message: targetAccess.reason });
    }

    const updated = await prisma.tmpAnalysis.update({
      where: { id: analysisId },
      data: {
        recordId: payload.recordId,
        tmpConcentration: payload.tmpConcentration,
        analysisDate: new Date(payload.analysisDate),
        method: payload.method,
        notes: payload.notes || null
      }
    });

    return res.status(200).json({ message: 'TMP 检测数据已更新。', data: updated });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ message: error.errors[0]?.message || '输入参数不合法。' });
    }
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const analysisId = Number(req.params.id);
    const existing = await prisma.tmpAnalysis.findUnique({
      where: { id: analysisId },
      include: { record: true }
    });

    if (!existing) {
      return res.status(404).json({ message: 'TMP 检测数据不存在。' });
    }

    if (req.user.role !== 'admin' && existing.record.userId !== req.user.userId) {
      return res.status(403).json({ message: '无权删除该 TMP 检测数据。' });
    }

    await prisma.tmpAnalysis.delete({ where: { id: analysisId } });
    return res.status(200).json({ message: 'TMP 检测数据已删除。' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
