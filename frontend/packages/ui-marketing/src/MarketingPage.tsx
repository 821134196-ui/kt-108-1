import { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  DatePicker,
  Select,
  Card,
  Tabs,
  Tag,
  message,
  Popconfirm,
  Descriptions,
  Divider,
} from 'antd';
import { PlusOutlined, GiftOutlined, ShareAltOutlined, ExperimentOutlined, SendOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { api, CouponStatusMap, CouponTypeMap, formatDate, formatDateTime } from '@gym/ui-common';

interface Coupon {
  id: string;
  name: string;
  type: string;
  value: number;
  minConsume?: number;
  startDate: string;
  endDate: string;
  totalCount: number;
  usedCount: number;
  isTrial: boolean;
  description?: string;
  createdAt: string;
}

interface TrialCourse {
  id: string;
  name: string;
  coach: any;
  store: any;
  startTime: string;
  capacity: number;
  bookings: any[];
}

export default function MarketingPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [trialCourses, setTrialCourses] = useState<TrialCourse[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [couponForm] = Form.useForm();
  const [issueForm] = Form.useForm();
  const [inviteForm] = Form.useForm();
  const [couponOpen, setCouponOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/marketing/coupons'),
      api.get('/marketing/trial-courses'),
      api.get('/marketing/referrals'),
    ]).then((res: any[]) => {
      const [cRes, tRes, rRes] = res;
      setCoupons(cRes.data);
      setTrialCourses(tRes.data);
      setReferrals(rRes.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCoupon = async (values: any) => {
    try {
      await api.post('/marketing/coupons', {
        ...values,
        startDate: values.range[0].toISOString(),
        endDate: values.range[1].toISOString(),
      });
      message.success('优惠券创建成功');
      setCouponOpen(false);
      couponForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleIssueCoupon = async (values: any) => {
    try {
      await api.post(`/marketing/coupons/${selectedCoupon?.id}/issue`, values);
      message.success('发放成功');
      setIssueOpen(false);
      issueForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '发放失败');
    }
  };

  const handleUseInvite = async (values: any) => {
    try {
      const res: any = await api.post('/marketing/invite/use', values);
      message.success(res.message || '邀请已生效');
      setInviteOpen(false);
      inviteForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '失败');
    }
  };

  const handleUseCoupon = async (id: string) => {
    try {
      await api.post(`/marketing/coupons/use/${id}`);
      message.success('已使用');
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '操作失败');
    }
  };

  const couponColumns: ColumnsType<Coupon> = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (t) => <Tag>{CouponTypeMap[t]}</Tag>,
    },
    {
      title: '体验券',
      dataIndex: 'isTrial',
      key: 'isTrial',
      render: (v) => v ? <Tag color="green">是</Tag> : '否',
    },
    { title: '面值', key: 'value', render: (_, r) => {
      if (r.type === 'DISCOUNT') return `${r.value}折`;
      if (r.type === 'CASH') return `¥${r.value}`;
      return '免费';
    }},
    { title: '有效期', key: 'range', render: (_, r) => `${formatDate(r.startDate)} ~ ${formatDate(r.endDate)}` },
    {
      title: '领取情况',
      key: 'count',
      render: (_, r) => `${r.usedCount}/${r.totalCount}`,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button size="small" type="primary" icon={<SendOutlined />} onClick={() => {
          setSelectedCoupon(record);
          issueForm.resetFields();
          setIssueOpen(true);
        }}>发放</Button>
      ),
    },
  ];

  const trialColumns: ColumnsType<TrialCourse> = [
    { title: '课程名称', dataIndex: 'name', key: 'name' },
    { title: '教练', key: 'coach', render: (_, r) => r.coach?.name },
    { title: '门店', key: 'store', render: (_, r) => r.store?.name },
    { title: '时间', key: 'time', render: (_, r) => formatDateTime(r.startTime) },
    { title: '预约', key: 'bookings', render: (_, r) => `${r.bookings?.length || 0}/${r.capacity}` },
  ];

  return (
    <div>
      <Card>
        <Tabs
          defaultActiveKey="coupons"
          items={[
            {
              key: 'coupons',
              label: '优惠券管理',
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => { couponForm.resetFields(); setCouponOpen(true); }}>
                      新增优惠券
                    </Button>
                  </Space>
                  <Table<Coupon>
                    loading={loading}
                    columns={couponColumns}
                    dataSource={coupons}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                  />
                </div>
              ),
            },
            {
              key: 'trial',
              label: '体验课',
              icon: <ExperimentOutlined />,
              children: (
                <div>
                  <Descriptions title="体验课说明" bordered size="small" column={1} style={{ marginBottom: 16 }}>
                    <Descriptions.Item label="说明">在课程管理中创建课程时勾选"体验课"即可</Descriptions.Item>
                  </Descriptions>
                  <Table<TrialCourse>
                    loading={loading}
                    columns={trialColumns}
                    dataSource={trialCourses}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                  />
                </div>
              ),
            },
            {
              key: 'referral',
              label: '邀请有礼',
              icon: <ShareAltOutlined />,
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <Button type="primary" onClick={() => { inviteForm.resetFields(); setInviteOpen(true); }}>
                      使用邀请码
                    </Button>
                  </Space>
                  <Table
                    loading={loading}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                    columns={[
                      { title: '姓名', dataIndex: 'name', key: 'name' },
                      { title: '手机号', dataIndex: 'phone', key: 'phone' },
                      { title: '邀请码', dataIndex: 'referralCode', key: 'referralCode', render: (c) => <Tag color="blue">{c}</Tag> },
                      { title: '邀请人', key: 'referrer', render: (_, r: any) => r.referrer?.name || '-' },
                      { title: '邀请人数', key: 'count', render: (_, r: any) => r._count?.referrals || 0 },
                    ]}
                    dataSource={referrals}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal title="新增优惠券" open={couponOpen} onCancel={() => setCouponOpen(false)} footer={null} width={520}>
        <Form form={couponForm} layout="vertical" onFinish={handleCreateCoupon}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input placeholder="如：新人体验券" />
          </Form.Item>
          <Space.Compact block>
            <Form.Item name="type" label="类型" rules={[{ required: true }]} style={{ flex: 1, marginRight: 8 }}>
              <Select>
                <Select.Option value="DISCOUNT">折扣券</Select.Option>
                <Select.Option value="CASH">现金券</Select.Option>
                <Select.Option value="FREE_COURSE">免费课</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="value" label="面值" rules={[{ required: true }]} style={{ flex: 1 }}>
              <InputNumber min={0} style={{ width: '100%' }} placeholder="折扣填5-9.5，现金填金额" />
            </Form.Item>
          </Space.Compact>
          <Form.Item name="minConsume" label="最低消费（可选）">
            <InputNumber min={0} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="range" label="有效期" rules={[{ required: true }]}>
            <DatePicker.RangePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="totalCount" label="发放总量" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="isTrial" label="是否为体验券" valuePropName="checked" initialValue={false}>
            <Select>
              <Select.Option value={false}>否</Select.Option>
              <Select.Option value={true}>是</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="发放优惠券" open={issueOpen} onCancel={() => setIssueOpen(false)} footer={null}>
        {selectedCoupon && (
          <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="名称">{selectedCoupon.name}</Descriptions.Item>
            <Descriptions.Item label="类型">{CouponTypeMap[selectedCoupon.type]}</Descriptions.Item>
          </Descriptions>
        )}
        <Form form={issueForm} layout="vertical" onFinish={handleIssueCoupon}>
          <Form.Item name="memberId" label="会员ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="source" label="来源" initialValue="发放">
            <Select>
              <Select.Option value="发放">运营发放</Select.Option>
              <Select.Option value="邀请有礼">邀请有礼</Select.Option>
              <Select.Option value="活动">活动领取</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认发放</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="使用邀请码" open={inviteOpen} onCancel={() => setInviteOpen(false)} footer={null}>
        <Form form={inviteForm} layout="vertical" onFinish={handleUseInvite}>
          <Form.Item name="newMemberId" label="新会员ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="referralCode" label="邀请码" rules={[{ required: true }]}>
            <Input placeholder="输入老会员的邀请码" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
