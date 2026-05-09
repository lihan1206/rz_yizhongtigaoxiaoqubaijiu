import { z } from 'zod';

export const authSchema = z.object({
  username: z.string().min(3, '用户名至少 3 个字符').max(30, '用户名最多 30 个字符'),
  password: z.string().min(6, '密码至少 6 位').max(30, '密码最多 30 位')
});

export const recordSchema = z.object({
  name: z.string().min(2, '工艺名称至少 2 个字符').max(100, '工艺名称最多 100 个字符'),
  temperature: z.number().min(10, '温度不能低于 10℃').max(60, '温度不能高于 60℃'),
  humidity: z.number().min(20, '湿度不能低于 20%').max(100, '湿度不能高于 100%'),
  durationDays: z.number().int().min(1, '发酵天数至少 1 天').max(120, '发酵天数不能超过 120 天'),
  starterType: z.string().min(1, '请选择小曲类型').max(50, '小曲类型过长'),
  sugarLevel: z.number().min(0, '糖度不能为负数').max(40, '糖度不能超过 40'),
  phValue: z.number().min(0, 'pH 不能为负数').max(14, 'pH 最大为 14'),
  notes: z.string().max(500, '备注最多 500 字').optional().nullable()
});

export const analysisSchema = z.object({
  recordId: z.number().int().positive('请先选择发酵工艺'),
  tmpConcentration: z.number().min(0, 'TMP 含量不能为负数').max(9999, 'TMP 含量超过合理范围'),
  analysisDate: z.string().min(1, '请选择检测日期'),
  method: z.string().min(2, '检测方法至少 2 个字符').max(50, '检测方法过长'),
  notes: z.string().max(500, '备注最多 500 字').optional().nullable()
});
