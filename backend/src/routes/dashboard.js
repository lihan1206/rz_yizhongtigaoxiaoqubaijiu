const express = require('express');
const { stringify } = require('csv-stringify/sync');

const prisma = require('../utils/prisma');

const router = express.Router();

router.get('/compare', async (req, res, next) => {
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
            temperature: true,
            humidity: true,
            durationDays: true,
            starterType: true
          }
        }
      },
      orderBy: [{ analysisDate: 'asc' }]
    });

    const grouped = analyses.reduce((acc, item) => {
      const key = item.record.id;
      if (!acc[key]) {
        acc[key] = {
          recordId: item.record.id,
          recordName: item.record.name,
          temperature: item.record.temperature,
          humidity: item.record.humidity,
          durationDays: item.record.durationDays,
          starterType: item.record.starterType,
          points: []
        };
      }
      acc[key].points.push({
        analysisDate: item.analysisDate,
        tmpConcentration: item.tmpConcentration
      });
      return acc;
    }, {});

    return res.status(200).json(Object.values(grouped));
  } catch (error) {
    return next(error);
  }
});

router.get('/recommendations', async (req, res, next) => {
  try {
    const records = await prisma.fermentationRecord.findMany({
      where: req.user.role === 'admin' ? {} : { userId: req.user.userId },
      include: {
        analyses: {
          orderBy: { analysisDate: 'desc' },
          take: 3
        }
      }
    });

    const recommendations = records.map((record) => {
      const latestTmp = record.analyses[0]?.tmpConcentration || 0;
      const recs = [];

      if (record.temperature < 32) {
        recs.push('建议将发酵温度提升到 32-35℃ 区间，以促进四甲基吡嗪生成。');
      }
      if (record.durationDays < 12) {
        recs.push('建议将发酵周期延长到 12-15 天，观察 TMP 增长曲线。');
      }
      if (record.humidity < 62) {
        recs.push('建议将发酵湿度提高到 62%-70%，提升菌群活性。');
      }
      if (record.phValue > 5.0) {
        recs.push('建议控制 pH 在 4.2-4.8，有助于风味与功能成分稳定。');
      }
      if (latestTmp < 30) {
        recs.push('当前 TMP 水平偏低，建议优先调整温度与发酵时长组合。');
      }
      if (recs.length === 0) {
        recs.push('当前工艺参数表现良好，建议保持并继续监测批次稳定性。');
      }

      return {
        recordId: record.id,
        recordName: record.name,
        latestTmp,
        recommendations: recs
      };
    });

    return res.status(200).json(recommendations);
  } catch (error) {
    return next(error);
  }
});

router.get('/export', async (req, res, next) => {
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
          include: {
            user: {
              select: { username: true }
            }
          }
        }
      },
      orderBy: [{ analysisDate: 'desc' }]
    });

    const rows = analyses.map((item) => ({
      用户名: item.record.user.username,
      工艺名称: item.record.name,
      小曲类型: item.record.starterType,
      发酵温度: item.record.temperature,
      发酵湿度: item.record.humidity,
      发酵天数: item.record.durationDays,
      糖度: item.record.sugarLevel,
      pH值: item.record.phValue,
      TMP含量_mg_L: item.tmpConcentration,
      检测方法: item.method,
      检测日期: item.analysisDate.toISOString().slice(0, 10),
      备注: item.notes || ''
    }));

    const csv = stringify(rows, {
      header: true
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="tmp-analysis-export.csv"');

    return res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
