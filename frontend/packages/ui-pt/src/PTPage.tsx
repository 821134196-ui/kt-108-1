import { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Select,
  DatePicker,
  TimePicker,
  Tag,
  Card,
  Tabs,
  Input,
  message,
  Popconfirm,
  Avatar,
  List,
} from 'antd';
import { PlusOutlined, CalendarOutlined, UserOutlined, CheckCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { api, BookingStatusMap, formatDate, formatDateTime } from '@gym/ui-common';

interface Schedule {
  id: string;
  coachId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  coach: any;
  session?: any;
}

interface Session {
  id: string;
  scheduleId: string;
  memberId: string;
  coachId: string;
  status: string;
  note?: string;
  member: any;
  coach: any;
  schedule: any;
  createdAt: string;
}

export default function PTPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [scheduleForm] = Form.useForm();
  const [bookForm] = Form.useForm();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [coachFilter, setCoachFilter] = useState<string | undefined>(undefined);
  const [dateFilter, setDateFilter] = useState<any>(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/courses/coaches'),
      api.get('/pt/schedules', { params: { coachId: coachFilter, date: dateFilter ? dateFilter.format('YYYY-MM-DD') : undefined } }),
      api.get('/pt/sessions'),
    ]).then((res: any[]) => {
      const [cRes, sRes, sessRes] = res;
      setCoaches(cRes.data);
      setSchedules(sRes.data);
      setSessions(sessRes.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [coachFilter, dateFilter]);

  const handleCreateSchedule = async (values: any) => {
      try {
        await api.post('/pt/schedules', {
          coachId: values.coachId,
          date: values.date.toISOString(),
          startTime: values.startTime.format('HH:mm'),
          endTime: values.endTime.format('HH:mm'),
        });
        message.success('档期创建成功');
        setScheduleOpen(false);
        scheduleForm.resetFields();
        loadData();
      } catch (e: any) {
        message.error(e?.response?.data?.error || '创建失败');
      }
    };

  const handleBook = async (values: any) => {
      try {
        const res: any = await api.post('/pt/book', {
          scheduleId: selectedSchedule?.id,
          memberId: values.memberId,
          note: values.note,
        });
        message.success(res.message || '预约成功');
        setBookOpen(false);
        bookForm.resetFields();
        loadData();
      } catch (e: any) {
        message.error(e?.response?.data?.error || '预约失败');
      }
    };

  const handleComplete = async (id: string) => {
      try {
        await api.post(`/pt/sessions/${id}/complete`);
        message.success('已完成');
        loadData();
      } catch (e: any) {
        message.error(e?.response?.data?.error || '操作失败');
      }
    };

  const handleCancel = async (id: string) => {
      try {
        await api.post(`/pt/sessions/${id}/cancel`);
        message.success('已取消');
        loadData();
      } catch (e: any) {
        message.error(e?.response?.data?.error || '取消失败');
      }
    };

  const scheduleColumns: ColumnsType<Schedule> = [
    { title: '日期', key: 'date', render: (_, r) => formatDate(r.date) },
    { title: '教练', key: 'coach', render: (_, r) => r.coach?.name },
    { title: '开始时间', dataIndex: 'startTime' },
    { title: '结束时间', dataIndex: 'endTime' },
    {
      title: '状态',
      key: 'status',
      render: (s: any, r) => {
        if (r.session) {
          return <Tag color="blue">已预约</Tag>;
        }
        const colorMap: Record<string, string> = {
          AVAILABLE: 'green',
          BOOKED: 'blue',
          LEAVE: 'red',
        };
        const labelMap: Record<string, string> = {
          AVAILABLE: '可预约',
          BOOKED: '已约',
          LEAVE: '请假',
        };
        return <Tag color={colorMap[s] || 'default'}>{labelMap[s] || s}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          {record.status === 'AVAILABLE' && !record.session && (
            <Button size="small" type="primary" onClick={() => {
              setSelectedSchedule(record);
              bookForm.resetFields();
              setBookOpen(true);
            }}>预约</Button>
          )}
        </Space>
      ),
    },
  ];

  const sessionColumns: ColumnsType<Session> = [
    { title: '会员', key: 'member', render: (_, r) => r.member?.name },
    { title: '教练', key: 'coach', render: (_, r) => r.coach?.name },
    { title: '日期', key: 'date', render: (_, r) => formatDate(r.schedule?.date) },
    { title: '时间', key: 'time', render: (_, r) => `${r.schedule?.startTime} - ${r.schedule?.endTime}` },
    {
      title: '状态',
      dataIndex: 'status',
      render: (s) => {
        const colorMap: Record<string, string> = {
          CONFIRMED: 'blue',
          COMPLETED: 'green',
          CANCELLED: 'default',
        };
        return <Tag color={colorMap[s] || 'default'}>{BookingStatusMap[s]}</Tag>;
      },
    },
    { title: '备注', dataIndex: 'note' },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          {record.status === 'CONFIRMED' && (
            <>
              <Button size="small" type="primary" icon={<CheckCircleOutlined />} onClick={() => handleComplete(record.id)}>完成</Button>
              <Popconfirm title="确认取消？课时会退还" onConfirm={() => handleCancel(record.id)}>
                <Button size="small" danger>取消</Button>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card>
        <Tabs
          defaultActiveKey="schedules"
          items={[
            {
              key: 'schedules',
              label: '教练档期',
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <Select
                      placeholder="选择教练"
                      allowClear
                      style={{ width: 180 }}
                      value={coachFilter}
                      onChange={setCoachFilter}
                    >
                      {coaches.map((c) => (
                        <Select.Option key={c.id} value={c.id}>{c.name}</Select.Option>
                      ))}
                    </Select>
                    <DatePicker value={dateFilter} onChange={setDateFilter} allowClear placeholder="选择日期" />
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => { scheduleForm.resetFields(); setScheduleOpen(true); }}>
                      新增档期
                    </Button>
                  </Space>
                  <Table<Schedule>
                    loading={loading}
                    columns={scheduleColumns}
                    dataSource={schedules}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                  />
                </div>
              ),
            },
            {
              key: 'sessions',
              label: '私教课程',
              children: (
                <Table<Session>
                  loading={loading}
                  columns={sessionColumns}
                  dataSource={sessions}
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal title="新增档期" open={scheduleOpen} onCancel={() => setScheduleOpen(false)} footer={null}>
        <Form form={scheduleForm} layout="vertical" onFinish={handleCreateSchedule}>
          <Form.Item name="coachId" label="教练" rules={[{ required: true }]}>
            <Select>
              {coaches.map((c) => (
                <Select.Option key={c.id}>{c.name} - {c.specialty}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="date" label="日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item name="startTime" label="开始时间" rules={[{ required: true }]} style={{ flex: 1, marginRight: 8 }}>
              <TimePicker format="HH:mm" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="endTime" label="结束时间" rules={[{ required: true }]} style={{ flex: 1 }}>
              <TimePicker format="HH:mm" style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="预约私教课" open={bookOpen} onCancel={() => setBookOpen(false)} footer={null}>
        <Form form={bookForm} layout="vertical" onFinish={handleBook}>
          <Form.Item label="档期信息">
            <div>
              {selectedSchedule && (
                <div>
                教练：{selectedSchedule.coach?.name}<br />
                时间：{formatDate(selectedSchedule.date)} {selectedSchedule.startTime} - {selectedSchedule.endTime}
              </div>
              )}
            </div>
          </Form.Item>
          <Form.Item name="memberId" label="会员ID" rules={[{ required: true }]}>
            <Input placeholder="请输入会员ID" />
          </Form.Item>
          <Form.Item name="note" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认预约（自动扣减课时）</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
