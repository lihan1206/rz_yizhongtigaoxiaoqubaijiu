import { useEffect, useMemo, useState } from 'react';
import {
  App as AntApp,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  Input,
  InputNumber,
  Layout,
  Menu,
  Modal,
  Result,
  Select,
  Skeleton,
  Space,
  Spin,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography
} from 'antd';
import {
  BarChartOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  LogoutOutlined,
  MedicineBoxOutlined,
  TeamOutlined,
  BulbOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  DownloadOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';

import api from './services/api';
import { analysisSchema, authSchema, recordSchema } from './utils/validators';

const { Header, Sider, Content, Footer } = Layout;
const { Title, Paragraph, Text } = Typography;

function toNumber(value) {
  if (typeof value === 'number') {
    return value;
  }
  return Number(value);
}

function getErrorMessage(error) {
  return error?.response?.data?.message || '请求失败，请稍后重试。';
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function LoginPanel({ onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [authForm] = Form.useForm();
  const [registerForm] = Form.useForm();
  const { notification } = AntApp.useApp();

  const handleAuth = async (type, form) => {
    try {
      const values = await form.validateFields();
      const parsed = authSchema.parse(values);
      setLoading(true);
      const response = await api.post(`/auth/${type}`, parsed);
      const { token, user, message } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      notification.success({ message: '操作成功', description: message });
      onSuccess({ token, user });
    } catch (error) {
      const msg = error?.errors?.[0]?.message || getErrorMessage(error);
      notification.error({ message: '操作失败', description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <section className="surface-card w-full max-w-5xl overflow-hidden">
        <div className="grid md:grid-cols-2">
          <div className="p-8 bg-gradient-to-br from-blue-50 via-cyan-50 to-emerald-50">
            <Tag color="blue">一种提高小曲白酒四甲基吡嗪的方法平台</Tag>
            <Title level={2} className="!mt-5 !mb-4">
              一种提高小曲白酒四甲基吡嗪的方法平台
            </Title>
            <Paragraph className="!text-slate-600 !leading-7">
              通过真实工艺数据与检测结果，完成发酵参数管理、TMP 对比分析与提升建议推荐，支持快速决策与持续优化。
            </Paragraph>
            <Space size={12} wrap>
              <Tag icon={<ExperimentOutlined />} color="processing">
                工艺参数管理
              </Tag>
              <Tag icon={<BarChartOutlined />} color="success">
                TMP 趋势分析
              </Tag>
              <Tag icon={<BulbOutlined />} color="gold">
                智能建议推荐
              </Tag>
            </Space>
          </div>
          <div className="p-8">
            <Tabs
              defaultActiveKey="login"
              items={[
                {
                  key: 'login',
                  label: '登录',
                  children: (
                    <Form layout="vertical" form={authForm}>
                      <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                        <Input placeholder="请输入用户名" autoComplete="username" />
                      </Form.Item>
                      <Form.Item label="密码" name="password" rules={[{ required: true, message: '请输入密码' }]}>
                        <Input.Password placeholder="请输入密码" autoComplete="current-password" />
                      </Form.Item>
                      <Button type="primary" block loading={loading} onClick={() => handleAuth('login', authForm)}>
                        登录平台
                      </Button>
                    </Form>
                  )
                },
                {
                  key: 'register',
                  label: '注册',
                  children: (
                    <Form layout="vertical" form={registerForm}>
                      <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
                        <Input placeholder="请设置用户名" autoComplete="username" />
                      </Form.Item>
                      <Form.Item label="密码" name="password" rules={[{ required: true, message: '请输入密码' }]}>
                        <Input.Password placeholder="请设置密码" autoComplete="new-password" />
                      </Form.Item>
                      <Button type="primary" block loading={loading} onClick={() => handleAuth('register', registerForm)}>
                        注册并登录
                      </Button>
                    </Form>
                  )
                }
              ]}
            />
            <Paragraph className="!mt-4 !mb-0 !text-slate-500">
              默认管理员账号：<Text code>admin</Text> / <Text code>123456</Text>
            </Paragraph>
          </div>
        </div>
      </section>
    </main>
  );
}

function DashboardPage({ loading, compareData }) {
  const normalizedCompareData = safeArray(compareData).map((item) => ({
    ...item,
    points: safeArray(item?.points)
  }));

  const latestValues = normalizedCompareData
    .map((item) => item.points[item.points.length - 1]?.tmpConcentration || 0)
    .filter((v) => Number.isFinite(v));

  const avgTmp = latestValues.length ? (latestValues.reduce((a, b) => a + b, 0) / latestValues.length).toFixed(2) : '0.00';

  const chartOption = useMemo(() => {
    const legend = normalizedCompareData.map((item) => item.recordName);
    const series = normalizedCompareData.map((item) => ({
      name: item.recordName,
      type: 'line',
      smooth: true,
      data: item.points.map((point) => [dayjs(point.analysisDate).format('YYYY-MM-DD'), point.tmpConcentration])
    }));

    return {
      tooltip: { trigger: 'axis' },
      legend: { data: legend },
      xAxis: { type: 'time' },
      yAxis: { type: 'value', name: 'TMP 含量 (mg/L)' },
      series
    };
  }, [normalizedCompareData]);

  return (
    <section className="space-y-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="surface-card" bordered={false}>
          <Statistic title="工艺数量" value={normalizedCompareData.length} />
        </Card>
        <Card className="surface-card" bordered={false}>
          <Statistic title="平均 TMP 含量" value={avgTmp} suffix="mg/L" />
        </Card>
        <Card className="surface-card" bordered={false}>
          <Statistic title="最新检测点" value={latestValues.length} />
        </Card>
        <Card className="surface-card" bordered={false}>
          <Statistic title="分析状态" value={normalizedCompareData.length ? '已就绪' : '待录入'} />
        </Card>
      </div>
      <Card className="surface-card" bordered={false} title="工艺对比趋势图">
        {loading ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : normalizedCompareData.length ? (
          <ReactECharts option={chartOption} style={{ height: 380 }} />
        ) : (
          <Empty description="暂无可分析数据，请先录入发酵工艺和 TMP 检测记录" />
        )}
      </Card>
    </section>
  );
}

function RecordsPage({ records, loading, onCreate, onUpdate, onDelete }) {
  const normalizedRecords = safeArray(records);
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { notification } = AntApp.useApp();

  const showCreate = () => {
    setEditing(null);
    form.resetFields();
    setOpen(true);
  };

  const showEdit = (row) => {
    setEditing(row);
    form.setFieldsValue(row);
    setOpen(true);
  };

  const submit = async () => {
    try {
      const values = await form.validateFields();
      const parsed = recordSchema.parse({
        ...values,
        temperature: toNumber(values.temperature),
        humidity: toNumber(values.humidity),
        durationDays: toNumber(values.durationDays),
        sugarLevel: toNumber(values.sugarLevel),
        phValue: toNumber(values.phValue)
      });

      if (editing) {
        await onUpdate(editing.id, parsed);
      } else {
        await onCreate(parsed);
      }
      setOpen(false);
    } catch (error) {
      const msg = error?.errors?.[0]?.message || getErrorMessage(error);
      notification.error({ message: '保存失败', description: msg });
    }
  };

  const columns = [
    { title: '工艺名称', dataIndex: 'name', key: 'name', width: 180 },
    { title: '温度(℃)', dataIndex: 'temperature', key: 'temperature' },
    { title: '湿度(%)', dataIndex: 'humidity', key: 'humidity' },
    { title: '天数', dataIndex: 'durationDays', key: 'durationDays' },
    { title: '小曲类型', dataIndex: 'starterType', key: 'starterType' },
    {
      title: '最近 TMP',
      key: 'tmp',
      render: (_, row) => `${row?.analyses?.[0]?.tmpConcentration ?? '无'} mg/L`
    },
    {
      title: '操作',
      key: 'actions',
      width: 170,
      render: (_, row) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => showEdit(row)}>
            编辑
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => {
              Modal.confirm({
                title: '确认删除该发酵工艺？',
                content: '删除后会连同该工艺下所有 TMP 检测数据一并移除，此操作不可恢复。',
                okText: '确认删除',
                cancelText: '取消',
                okButtonProps: { danger: true },
                onOk: () => onDelete(row.id)
              });
            }}
          >
            删除
          </Button>
        </Space>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <Card className="surface-card" bordered={false}>
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <Title level={4} className="!mb-0">
            发酵工艺参数管理
          </Title>
          <Button type="primary" icon={<PlusOutlined />} onClick={showCreate}>
            新建工艺
          </Button>
        </div>
      </Card>
      <Card className="surface-card" bordered={false}>
        <Table rowKey="id" columns={columns} loading={loading} dataSource={normalizedRecords} scroll={{ x: 1000 }} />
        {!loading && !normalizedRecords.length && <Empty description="暂无发酵工艺数据，点击右上角“新建工艺”开始录入" />}
      </Card>
      <Modal
        title={editing ? '编辑发酵工艺' : '新建发酵工艺'}
        open={open}
        onOk={submit}
        onCancel={() => setOpen(false)}
        okText="保存"
        cancelText="取消"
        width={760}
      >
        <Form layout="vertical" form={form}>
          <div className="grid md:grid-cols-2 gap-3">
            <Form.Item label="工艺名称" name="name" rules={[{ required: true, message: '请输入工艺名称' }]}>
              <Input placeholder="例如：传统高温发酵法" />
            </Form.Item>
            <Form.Item label="小曲类型" name="starterType" rules={[{ required: true, message: '请输入小曲类型' }]}>
              <Input placeholder="例如：米曲" />
            </Form.Item>
            <Form.Item label="发酵温度(℃)" name="temperature" rules={[{ required: true, message: '请输入发酵温度' }]}>
              <InputNumber min={10} max={60} className="!w-full" />
            </Form.Item>
            <Form.Item label="发酵湿度(%)" name="humidity" rules={[{ required: true, message: '请输入发酵湿度' }]}>
              <InputNumber min={20} max={100} className="!w-full" />
            </Form.Item>
            <Form.Item label="发酵天数" name="durationDays" rules={[{ required: true, message: '请输入发酵天数' }]}>
              <InputNumber min={1} max={120} className="!w-full" />
            </Form.Item>
            <Form.Item label="糖度" name="sugarLevel" rules={[{ required: true, message: '请输入糖度' }]}>
              <InputNumber min={0} max={40} className="!w-full" />
            </Form.Item>
            <Form.Item label="pH 值" name="phValue" rules={[{ required: true, message: '请输入 pH 值' }]}>
              <InputNumber min={0} max={14} className="!w-full" step={0.1} />
            </Form.Item>
          </div>
          <Form.Item label="备注" name="notes">
            <Input.TextArea rows={3} placeholder="可填写工艺说明、批次差异等内容" />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}

function AnalysisPage({ records, analyses, loading, onCreate, onUpdate, onDelete }) {
  const normalizedRecords = safeArray(records);
  const normalizedAnalyses = safeArray(analyses);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const { notification } = AntApp.useApp();

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    form.setFieldsValue({
      ...row,
      analysisDate: dayjs(row.analysisDate)
    });
    setOpen(true);
  };

  const submit = async () => {
    try {
      const values = await form.validateFields();
      const parsed = analysisSchema.parse({
        recordId: toNumber(values.recordId),
        tmpConcentration: toNumber(values.tmpConcentration),
        analysisDate: values.analysisDate.format('YYYY-MM-DD'),
        method: values.method,
        notes: values.notes || null
      });
      if (editing) {
        await onUpdate(editing.id, parsed);
      } else {
        await onCreate(parsed);
      }
      setOpen(false);
    } catch (error) {
      const msg = error?.errors?.[0]?.message || getErrorMessage(error);
      notification.error({ message: '保存失败', description: msg });
    }
  };

  const columns = [
    { title: '工艺名称', dataIndex: ['record', 'name'], key: 'recordName', width: 180 },
    { title: 'TMP 含量(mg/L)', dataIndex: 'tmpConcentration', key: 'tmpConcentration', width: 150 },
    { title: '检测方法', dataIndex: 'method', key: 'method', width: 120 },
    {
      title: '检测日期',
      dataIndex: 'analysisDate',
      key: 'analysisDate',
      width: 130,
      render: (value) => dayjs(value).format('YYYY-MM-DD')
    },
    {
      title: '操作',
      key: 'actions',
      width: 170,
      render: (_, row) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => {
              Modal.confirm({
                title: '确认删除该 TMP 检测记录？',
                content: '删除后无法恢复，请确认是否继续。',
                okText: '确认删除',
                cancelText: '取消',
                okButtonProps: { danger: true },
                onOk: () => onDelete(row.id)
              });
            }}
          >
            删除
          </Button>
        </Space>
      )
    }
  ];

  return (
    <section className="space-y-4">
      <Card className="surface-card" bordered={false}>
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <Title level={4} className="!mb-0">
            四甲基吡嗪检测数据录入
          </Title>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} disabled={!normalizedRecords.length}>
            新建检测数据
          </Button>
        </div>
      </Card>
      <Card className="surface-card" bordered={false}>
        <Table rowKey="id" columns={columns} dataSource={normalizedAnalyses} loading={loading} scroll={{ x: 900 }} />
        {!loading && !normalizedAnalyses.length && <Empty description="暂无 TMP 检测数据，请先创建发酵工艺并录入检测结果" />}
      </Card>
      <Modal
        title={editing ? '编辑 TMP 检测记录' : '新建 TMP 检测记录'}
        open={open}
        onOk={submit}
        onCancel={() => setOpen(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form layout="vertical" form={form}>
          <Form.Item label="关联工艺" name="recordId" rules={[{ required: true, message: '请选择工艺' }]}>
            <Select
              placeholder="请选择工艺"
              options={normalizedRecords.map((item) => ({ value: item.id, label: `${item.name}（${item.starterType}）` }))}
            />
          </Form.Item>
          <Form.Item label="TMP 含量(mg/L)" name="tmpConcentration" rules={[{ required: true, message: '请输入 TMP 含量' }]}>
            <InputNumber min={0} className="!w-full" />
          </Form.Item>
          <Form.Item label="检测方法" name="method" rules={[{ required: true, message: '请输入检测方法' }]}>
            <Input placeholder="例如：HPLC" />
          </Form.Item>
          <Form.Item label="检测日期" name="analysisDate" rules={[{ required: true, message: '请选择检测日期' }]}>
            <DatePicker className="!w-full" />
          </Form.Item>
          <Form.Item label="备注" name="notes">
            <Input.TextArea rows={3} placeholder="可填写样本批次、仪器参数等" />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}

function RecommendationPage({ loading, recommendations, onExport }) {
  const normalizedRecommendations = safeArray(recommendations).map((item) => ({
    ...item,
    recommendations: safeArray(item?.recommendations)
  }));

  return (
    <section className="space-y-4">
      <Card className="surface-card" bordered={false}>
        <div className="flex flex-wrap justify-between gap-3">
          <Title level={4} className="!mb-0">
            提升建议推荐
          </Title>
          <Button type="primary" icon={<DownloadOutlined />} onClick={onExport}>
            导出 CSV 数据
          </Button>
        </div>
      </Card>
      {loading ? (
        <Card className="surface-card" bordered={false}>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ) : (
        <>
          {!normalizedRecommendations.length && <Empty description="暂无建议数据，请先录入工艺和检测记录后再查看" />}
          {normalizedRecommendations.map((item) => (
            <Card key={item.recordId} className="surface-card" bordered={false}>
              <Descriptions column={{ xs: 1, md: 2 }} title={item.recordName}>
                <Descriptions.Item label="最新 TMP">{item.latestTmp} mg/L</Descriptions.Item>
                <Descriptions.Item label="建议条数">{item.recommendations.length}</Descriptions.Item>
              </Descriptions>
              <Space direction="vertical" className="w-full">
                {item.recommendations.map((text, index) => (
                  <Tag key={`${item.recordId}-${index}`} color="processing" className="!px-3 !py-1 !text-sm !rounded-lg">
                    建议 {index + 1}：{text}
                  </Tag>
                ))}
              </Space>
            </Card>
          ))}
        </>
      )}
    </section>
  );
}

function HelpPage() {
  return (
    <section className="space-y-4">
      <Card className="surface-card" bordered={false}>
        <Title level={4}>帮助与文档</Title>
        <Paragraph>
          四甲基吡嗪（TMP）是白酒中重要的香气与功能性成分。本平台用于记录发酵工艺参数与 TMP 检测结果，并通过对比分析给出优化建议。
        </Paragraph>
        <Paragraph>
          使用建议：先录入发酵工艺，再录入对应的 TMP 检测数据。系统会在“仪表盘”和“提升建议”中自动生成趋势图与优化方向。
        </Paragraph>
        <Paragraph>
          删除数据时会弹出确认框，避免误删。建议定期导出 CSV，便于科研归档与报告撰写。
        </Paragraph>
      </Card>
    </section>
  );
}

function MainPanel({ user, onLogout }) {
  const [activeKey, setActiveKey] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [compareData, setCompareData] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const { notification } = AntApp.useApp();

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [recordsRes, analysesRes, compareRes, recRes] = await Promise.all([
        api.get('/records'),
        api.get('/analyses'),
        api.get('/dashboard/compare'),
        api.get('/dashboard/recommendations')
      ]);
      setRecords(safeArray(recordsRes.data));
      setAnalyses(safeArray(analysesRes.data));
      setCompareData(safeArray(compareRes.data));
      setRecommendations(safeArray(recRes.data));
    } catch (error) {
      if (error?.response?.status === 401) {
        notification.warning({ message: '登录已失效', description: '请重新登录后继续操作。' });
        onLogout();
        return;
      }
      notification.error({ message: '数据加载失败', description: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleCreateRecord = async (payload) => {
    await api.post('/records', payload);
    notification.success({ message: '保存成功', description: '发酵工艺已创建。' });
    fetchAll();
  };

  const handleUpdateRecord = async (id, payload) => {
    await api.put(`/records/${id}`, payload);
    notification.success({ message: '保存成功', description: '发酵工艺已更新。' });
    fetchAll();
  };

  const handleDeleteRecord = async (id) => {
    try {
      await api.delete(`/records/${id}`);
      notification.success({ message: '删除成功', description: '发酵工艺已删除。' });
      fetchAll();
    } catch (error) {
      notification.error({ message: '删除失败', description: getErrorMessage(error) });
    }
  };

  const handleCreateAnalysis = async (payload) => {
    await api.post('/analyses', payload);
    notification.success({ message: '保存成功', description: 'TMP 检测数据已录入。' });
    fetchAll();
  };

  const handleUpdateAnalysis = async (id, payload) => {
    await api.put(`/analyses/${id}`, payload);
    notification.success({ message: '保存成功', description: 'TMP 检测数据已更新。' });
    fetchAll();
  };

  const handleDeleteAnalysis = async (id) => {
    try {
      await api.delete(`/analyses/${id}`);
      notification.success({ message: '删除成功', description: 'TMP 检测数据已删除。' });
      fetchAll();
    } catch (error) {
      notification.error({ message: '删除失败', description: getErrorMessage(error) });
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/dashboard/export', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TMP检测导出_${dayjs().format('YYYYMMDD_HHmmss')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      notification.success({ message: '导出成功', description: 'CSV 文件已开始下载。' });
    } catch (error) {
      notification.error({ message: '导出失败', description: getErrorMessage(error) });
    }
  };

  const menuItems = [
    { key: 'dashboard', icon: <BarChartOutlined />, label: '仪表盘' },
    { key: 'records', icon: <ExperimentOutlined />, label: '发酵工艺' },
    { key: 'analyses', icon: <MedicineBoxOutlined />, label: 'TMP 检测' },
    { key: 'recommendations', icon: <BulbOutlined />, label: '提升建议' },
    { key: 'help', icon: <FileTextOutlined />, label: '帮助文档' }
  ];

  return (
    <Layout className="min-h-screen main-layout">
      <Sider
        breakpoint="lg"
        collapsedWidth="0"
        width={244}
        style={{ background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(8px)' }}
      >
        <div className="px-4 pt-6 pb-3">
          <Title level={4} className="!mb-1 !text-blue-800">
            一种提高小曲白酒四甲基吡嗪的方法平台
          </Title>
        
        </div>
        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          items={menuItems}
          onClick={(item) => setActiveKey(item.key)}
          style={{ background: 'transparent', borderInlineEnd: 0 }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: 'transparent', paddingInline: 20 }}>
          <header className="surface-card h-full flex justify-between items-center px-5">
            <Space>
              <TeamOutlined className="text-blue-600" />
              <Text strong>{user.username}</Text>
              <Tag color={user.role === 'admin' ? 'gold' : 'blue'}>{user.role === 'admin' ? '管理员' : '普通用户'}</Tag>
            </Space>
            <Button icon={<LogoutOutlined />} onClick={onLogout}>
              退出登录
            </Button>
          </header>
        </Header>
        <Content style={{ padding: '0 20px 20px' }}>
          <main className="space-y-4">
            <Card className="surface-card" bordered={false}>
              <Space wrap>
                <Tag color="blue">当前身份：{user.role === 'admin' ? '管理员' : '普通用户'}</Tag>
                <Text type="secondary">
                  {user.role === 'admin'
                    ? '你当前可查看全部用户数据。'
                    : '你当前仅可查看并操作自己创建的数据。'}
                </Text>
              </Space>
            </Card>
            {loading && (
              <div className="surface-card p-4">
                <Spin tip="正在加载数据..." />
              </div>
            )}
            {activeKey === 'dashboard' && <DashboardPage loading={loading} compareData={compareData} />}
            {activeKey === 'records' && (
              <RecordsPage
                records={records}
                loading={loading}
                onCreate={handleCreateRecord}
                onUpdate={handleUpdateRecord}
                onDelete={handleDeleteRecord}
              />
            )}
            {activeKey === 'analyses' && (
              <AnalysisPage
                records={records}
                analyses={analyses}
                loading={loading}
                onCreate={handleCreateAnalysis}
                onUpdate={handleUpdateAnalysis}
                onDelete={handleDeleteAnalysis}
              />
            )}
            {activeKey === 'recommendations' && (
              <RecommendationPage loading={loading} recommendations={recommendations} onExport={handleExport} />
            )}
            {activeKey === 'help' && <HelpPage />}
          </main>
        </Content>
        <Footer style={{ background: 'transparent', padding: '0 20px 20px' }}>
          <footer className="surface-card px-5 py-3 text-slate-500">
            一种提高小曲白酒四甲基吡嗪的方法平台 · 数据驱动发酵工艺优化
          </footer>
        </Footer>
      </Layout>
    </Layout>
  );
}

function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('token');
    const userText = localStorage.getItem('user');
    if (token && userText) {
      try {
        return { token, user: JSON.parse(userText) };
      } catch (_) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    return null;
  });

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth(null);
  };

  if (!auth) {
    return <LoginPanel onSuccess={setAuth} />;
  }

  if (!auth.user) {
    return <Result status="warning" title="用户信息无效，请重新登录" />;
  }

  return <MainPanel user={auth.user} onLogout={handleLogout} />;
}

export default App;
