const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seed() {
  const adminPassword = await bcrypt.hash('123456', 10);
  const userPassword = await bcrypt.hash('123456', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: adminPassword,
      role: 'admin'
    }
  });

  const researcher = await prisma.user.upsert({
    where: { username: 'researcher' },
    update: {},
    create: {
      username: 'researcher',
      password: userPassword,
      role: 'user'
    }
  });

  const recordsData = [
    {
      userId: admin.id,
      name: '传统高温发酵法',
      temperature: 34,
      humidity: 69,
      durationDays: 14,
      starterType: '米曲',
      sugarLevel: 15.8,
      phValue: 4.5,
      notes: '高温长周期，观察 TMP 增长趋势。'
    },
    {
      userId: researcher.id,
      name: '中温稳态发酵法',
      temperature: 30,
      humidity: 64,
      durationDays: 10,
      starterType: '麦曲',
      sugarLevel: 14.2,
      phValue: 4.8,
      notes: '用于与传统方法进行对比。'
    }
  ];

  for (const record of recordsData) {
    const existing = await prisma.fermentationRecord.findFirst({
      where: {
        userId: record.userId,
        name: record.name
      }
    });

    if (!existing) {
      const created = await prisma.fermentationRecord.create({ data: record });
      const baseValue = created.temperature > 32 ? 34.2 : 27.6;

      await prisma.tmpAnalysis.createMany({
        data: [
          {
            recordId: created.id,
            tmpConcentration: baseValue,
            analysisDate: new Date('2026-03-01'),
            method: 'HPLC',
            notes: '第一次检测'
          },
          {
            recordId: created.id,
            tmpConcentration: baseValue + 2.1,
            analysisDate: new Date('2026-03-10'),
            method: 'GC-MS',
            notes: '第二次检测'
          }
        ]
      });
    }
  }
}

seed()
  .catch(async (error) => {
    process.stderr.write(`种子数据初始化失败: ${error.message}\n`);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
