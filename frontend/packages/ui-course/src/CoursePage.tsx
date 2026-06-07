import { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Select,
  Input,
  InputNumber,
  DatePicker,
  Tag,
  Tabs,
  Card,
  List,
  Avatar,
  message,
  Popconfirm,
  Drawer,
  Descriptions,
} from 'antd';
import { PlusOutlined, CalendarOutlined, UserOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { api, CourseStatusMap, BookingStatusMap, formatDateTime, formatDate } from '@gym/ui-common';

interface Course {
  id: string;
  name: string;
  category: string;
  capacity: number;
  startTime: string;
  endTime: string;
  status: string;
  isTrial: boolean;
  description?: string;
  coach: any;
  store: any;
  bookings: any[];
}

interface Coach {
  id: string;
  name: string;
  phone: string;
  specialty: string;
  store: any;
}

export default function CoursePage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState<any>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [currentCourse, setCurrentCourse] = useState<Course | null>(null);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [courseForm] = Form.useForm();
  const [coachForm] = Form.useForm();
  const [bookForm] = Form.useForm();

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/courses', { params: date ? { date: date.format('YYYY-MM-DD') } : {} }),
      api.get('/courses/coaches'),
    ]).then((res: any[]) => {
      const [cRes, coachRes] = res;
      setCourses(cRes.data);
      setCoaches(coachRes.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [date]);

  const handleCreateCourse = async (values: any) => {
    try {
      await api.post('/courses', {
        ...values,
        startTime: values.time[0].toISOString(),
        endTime: values.time[1].toISOString(),
      });
      message.success('课程创建成功');
      setCreateOpen(false);
      courseForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleCreateCoach = async (values: any) => {
    try {
      await api.post('/courses/coaches', values);
      message.success('教练创建成功');
      setCoachOpen(false);
      coachForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleBook = async (values: any) => {
    try {
      const res: any = await api.post('/courses/book', values);
      message.success(res.message || '预约成功');
      setBookModalOpen(false);
      bookForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '预约失败');
    }
  };

  const handleCancel = async (bookingId: string) => {
    try {
      const res: any = await api.post(`/courses/bookings/${bookingId}/cancel`, { reason: '用户取消' });
      message.success(res.message || '取消成功');
      if (currentCourse) {
        const cRes: any = await api.get(`/courses/${currentCourse.id}`);
        setCurrentCourse(cRes.data);
      }
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '取消失败');
    }
  };

  const courseColumns: ColumnsType<Course> = [
    { title: '课程名称', dataIndex: 'name', key: 'name' },
    { title: '分类', dataIndex: 'category', key: 'category', render: (t) => <Tag>{t}</Tag> },
    {
      title: '体验课',
      dataIndex: 'isTrial',
      key: 'isTrial',
      render: (v) => v ? <Tag color="green">是</Tag> : '否',
    },
    { title: '教练', key: 'coach', render: (_, r) => r.coach?.name },
    { title: '门店', key: 'store', render: (_, r) => r.store?.name },
    { title: '开始时间', key: 'startTime', render: (_, r) => formatDateTime(r.startTime) },
    { title: '结束时间', key: 'endTime', render: (_, r) => formatDateTime(r.endTime) },
    {
      title: '预约情况',
      key: 'capacity',
      render: (_, r) => {
        const confirmed = r.bookings?.filter((b: any) => b.status === 'CONFIRMED').length || 0;
        return `${confirmed}/${r.capacity}`;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => <Tag color={s === 'SCHEDULED' ? 'blue' : s === 'ONGOING' ? 'green' : 'default'}>{CourseStatusMap[s]}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => {
            setCurrentCourse(record);
            setDetailOpen(true);
          }}>查看</Button>
          <Button size="small" type="primary" onClick={() => {
            setCurrentCourse(record);
            bookForm.setFieldsValue({ courseId: record.id });
            setBookModalOpen(true);
          }}>预约</Button>
        </Space>
      ),
    },
  ];

  const coachColumns: ColumnsType<Coach> = [
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { title: '手机号', dataIndex: 'phone', key: 'phone' },
    { title: '专长', dataIndex: 'specialty', key: 'specialty' },
    { title: '所属门店', key: 'store', render: (_, r) => r.store?.name },
  ];

  return (
    <div>
      <Card>
        <Tabs
          defaultActiveKey="courses"
          items={[
            {
              key: 'courses',
              label: '团课课表',
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <DatePicker value={date} onChange={setDate} placeholder="选择日期" allowClear />
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
                      新增课程
                    </Button>
                  </Space>
                  <Table<Course>
                    loading={loading}
                    columns={courseColumns}
                    dataSource={courses}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                  />
                </div>
              ),
            },
            {
              key: 'coaches',
              label: '教练管理',
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setCoachOpen(true)}>
                      新增教练
                    </Button>
                  </Space>
                  <Table<Coach>
                    loading={loading}
                    columns={coachColumns}
                    dataSource={coaches}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal title="新增课程" open={createOpen} onCancel={() => setCreateOpen(false)} footer={null} width={520}>
        <Form form={courseForm} layout="vertical" onFinish={handleCreateCourse}>
          <Space.Compact block style={{ marginBottom: 0 }}>
            <Form.Item name="storeId" label="门店" rules={[{ required: true }]} style={{ flex: 1, marginRight: 8 }}>
              <Select placeholder="请选择门店">
                {Array.from(new Set(coaches.map(c => c.store?.id))).filter(Boolean).map(sid => {
                  const s = coaches.find(c => c.store?.id === sid)?.store;
                  return <Select.Option key={sid} value={sid}>{s?.name}</Select.Option>;
                })}
              </Select>
            </Form.Item>
            <Form.Item name="coachId" label="教练" rules={[{ required: true }]} style={{ flex: 1 }}>
              <Select placeholder="请选择教练">
                {coaches.map(c => (
                  <Select.Option key={c.id} value={c.id}>{c.name} - {c.specialty}</Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Space.Compact>
          <Form.Item name="name" label="课程名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category" label="分类" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="力量">力量</Select.Option>
              <Select.Option value="有氧">有氧</Select.Option>
              <Select.Option value="瑜伽">瑜伽</Select.Option>
              <Select.Option value="舞蹈">舞蹈</Select.Option>
              <Select.Option value="搏击">搏击</Select.Option>
              <Select.Option value="其他">其他</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="capacity" label="容量" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="time" label="课程时间" rules={[{ required: true }]}>
            <DatePicker.RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="isTrial" label="是否体验课" valuePropName="checked">
            <Select>
              <Select.Option value={false}>否</Select.Option>
              <Select.Option value={true}>是</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="新增教练" open={coachOpen} onCancel={() => setCoachOpen(false)} footer={null}>
        <Form form={coachForm} layout="vertical" onFinish={handleCreateCoach}>
          <Form.Item name="storeId" label="所属门店" rules={[{ required: true }]}>
            <Select placeholder="请选择门店">
              {Array.from(new Set(coaches.map(c => c.store?.id))).filter(Boolean).map(sid => {
                const s = coaches.find(c => c.store?.id === sid)?.store;
                return <Select.Option key={sid} value={sid}>{s?.name}</Select.Option>;
              })}
            </Select>
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="手机号" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="specialty" label="专长" rules={[{ required: true }]}>
            <Input placeholder="如：力量训练、瑜伽" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title="课程详情" width={560} open={detailOpen} onClose={() => setDetailOpen(false)}>
        {currentCourse && (
          <>
            <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="课程名称">{currentCourse.name}</Descriptions.Item>
              <Descriptions.Item label="教练">{currentCourse.coach?.name}</Descriptions.Item>
              <Descriptions.Item label="门店">{currentCourse.store?.name}</Descriptions.Item>
              <Descriptions.Item label="时间">{formatDateTime(currentCourse.startTime)} ~ {formatDateTime(currentCourse.endTime)}</Descriptions.Item>
              <Descriptions.Item label="容量">{currentCourse.capacity}</Descriptions.Item>
              <Descriptions.Item label="状态"><Tag>{CourseStatusMap[currentCourse.status]}</Tag></Descriptions.Item>
              <Descriptions.Item label="描述">{currentCourse.description || '-'}</Descriptions.Item>
            </Descriptions>
            <h4>预约名单 ({currentCourse.bookings?.length || 0})</h4>
            <List
              dataSource={currentCourse.bookings}
              renderItem={(b: any) => (
                <List.Item key={b.id}>
                  <List.Item.Meta
                    avatar={<Avatar icon={<UserOutlined />} />}
                    title={
                      <Space>
                        {b.member?.name}
                        <Tag color={b.status === 'CONFIRMED' ? 'green' : b.status === 'WAITLIST' ? 'orange' : 'default'}>
                          {BookingStatusMap[b.status]}
                          {b.status === 'WAITLIST' && b.waitlistPos ? ` #${b.waitlistPos}` : ''}
                        </Tag>
                        {b.penaltyApplied && <Tag color="red">已惩罚</Tag>}
                      </Space>
                    }
                    description={`预约时间：${formatDateTime(b.bookedAt)}`}
                  />
                  {(b.status === 'CONFIRMED' || b.status === 'WAITLIST') && (
                    <Popconfirm title="确认取消该预约？(2小时内取消会扣次数)" onConfirm={() => handleCancel(b.id)}>
                      <Button size="small" danger>取消</Button>
                    </Popconfirm>
                  )}
                </List.Item>
              )}
            />
          </>
        )}
      </Drawer>

      <Modal title="预约课程" open={bookModalOpen} onCancel={() => setBookModalOpen(false)} footer={null}>
        <Form form={bookForm} layout="vertical" onFinish={handleBook}>
          <Form.Item name="courseId" label="课程ID">
            <Input disabled />
          </Form.Item>
          <Form.Item name="memberId" label="会员ID" rules={[{ required: true, message: '请输入会员ID' }]}>
            <Input placeholder="请输入会员ID" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认预约</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
