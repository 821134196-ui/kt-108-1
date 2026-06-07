import { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  Card,
  Tabs,
  Tag,
  Drawer,
  List,
  DatePicker,
  TimePicker,
  Select,
  message,
  Descriptions,
  Divider,
} from 'antd';
import { PlusOutlined, ShopOutlined, AppstoreOutlined, ExperimentOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { api, formatDate, formatDateTime } from '@gym/ui-common';

interface Store {
  id: string;
  name: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  createdAt: string;
}

interface Equipment {
  id: string;
  storeId: string;
  name: string;
  zone: string;
  totalSlots: number;
  bookings: any[];
}

interface BodyTest {
  id: string;
  memberId: string;
  storeId: string;
  height: number;
  weight: number;
  bmi?: number;
  bodyFat?: number;
  muscleMass?: number;
  note?: string;
  testedAt: string;
  member?: any;
  store?: any;
}

export default function StorePage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [bodyTests, setBodyTests] = useState<BodyTest[]>([]);
  const [loading, setLoading] = useState(false);
  const [storeForm] = Form.useForm();
  const [equipForm] = Form.useForm();
  const [testForm] = Form.useForm();
  const [bookEquipForm] = Form.useForm();
  const [storeOpen, setStoreOpen] = useState(false);
  const [equipOpen, setEquipOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [bookEquipOpen, setBookEquipOpen] = useState(false);
  const [currentStore, setCurrentStore] = useState<Store | null>(null);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [equipmentDetailOpen, setEquipmentDetailOpen] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/stores'),
    ]).then((res: any[]) => {
      const [sRes] = res;
      setStores(sRes.data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadEquipment = async (storeId: string) => {
    const res: any = await api.get(`/stores/${storeId}/equipment`);
    setEquipment(res.data);
  };

  const loadBodyTests = async () => {
    const res: any = await api.get('/stores');
    const allTests: BodyTest[] = [];
    for (const s of res.data) {
      const tests = await api.get(`/members`);
    }
    setBodyTests(allTests);
  };

  const handleCreateStore = async (values: any) => {
    try {
      await api.post('/stores', values);
      message.success('门店创建成功');
      setStoreOpen(false);
      storeForm.resetFields();
      loadData();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleCreateEquipment = async (values: any) => {
    try {
      await api.post('/stores/equipment', values);
      message.success('器械区创建成功');
      setEquipOpen(false);
      equipForm.resetFields();
      if (currentStore) loadEquipment(currentStore.id);
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleCreateTest = async (values: any) => {
    try {
      await api.post('/stores/bodytest', values);
      message.success('体测记录创建成功');
      setTestOpen(false);
      testForm.resetFields();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleBookEquipment = async (values: any) => {
    try {
      await api.post('/stores/equipment/book', {
        equipmentId: selectedEquipment?.id,
        memberId: values.memberId,
        startTime: values.time[0].toISOString(),
        endTime: values.time[1].toISOString(),
      });
      message.success('预约成功');
      setBookEquipOpen(false);
      bookEquipForm.resetFields();
      if (selectedEquipment) openEquipmentDetail(selectedEquipment);
    } catch (e: any) {
      message.error(e?.response?.data?.error || '预约失败');
    }
  };

  const openEquipmentDetail = async (eq: Equipment) => {
    setSelectedEquipment(eq);
    setEquipmentDetailOpen(true);
    const res: any = await api.get(`/stores/equipment/${eq.id}/bookings`);
    setBookings(res.data);
  };

  const storeColumns: ColumnsType<Store> = [
    { title: '门店名称', dataIndex: 'name', key: 'name' },
    { title: '地址', dataIndex: 'address', key: 'address' },
    { title: '电话', dataIndex: 'phone', key: 'phone' },
    { title: '营业时间', key: 'hours', render: (_, r) => `${r.openTime} - ${r.closeTime}` },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button size="small" onClick={() => {
          setCurrentStore(record);
          loadEquipment(record.id);
        }}>查看器械区</Button>
      ),
    },
  ];

  const equipColumns: ColumnsType<Equipment> = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    { title: '区域', dataIndex: 'zone', key: 'zone', render: (z) => <Tag>{z}</Tag> },
    { title: '总槽位', dataIndex: 'totalSlots', key: 'totalSlots' },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEquipmentDetail(record)}>查看预约</Button>
          <Button size="small" type="primary" onClick={() => {
            setSelectedEquipment(record);
            bookEquipForm.resetFields();
            setBookEquipOpen(true);
          }}>预约</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card>
        <Tabs
          defaultActiveKey="stores"
          items={[
            {
              key: 'stores',
              label: '门店列表',
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => { storeForm.resetFields(); setStoreOpen(true); }}>
                      新增门店
                    </Button>
                  </Space>
                  <Table<Store>
                    loading={loading}
                    columns={storeColumns}
                    dataSource={stores}
                    rowKey="id"
                    pagination={{ pageSize: 10 }}
                  />

                  {currentStore && (
                    <>
                      <Divider>{currentStore.name} - 器械区</Divider>
                      <Space style={{ marginBottom: 16 }}>
                        <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => {
                          equipForm.resetFields();
                          equipForm.setFieldsValue({ storeId: currentStore.id });
                          setEquipOpen(true);
                        }}>
                          新增器械区
                        </Button>
                      </Space>
                      <Table<Equipment>
                        columns={equipColumns}
                        dataSource={equipment}
                        rowKey="id"
                        pagination={{ pageSize: 5 }}
                      />
                    </>
                  )}
                </div>
              ),
            },
            {
              key: 'bodytest',
              label: '体测记录',
              children: (
                <div>
                  <Space style={{ marginBottom: 16 }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => { testForm.resetFields(); setTestOpen(true); }}>
                      新增体测
                    </Button>
                  </Space>
                  <Descriptions title="体测记录统计" bordered size="small" column={2} style={{ marginBottom: 16 }}>
                    <Descriptions.Item label="说明">请在输入会员ID后输入体测数据</Descriptions.Item>
                  </Descriptions>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal title="新增门店" open={storeOpen} onCancel={() => setStoreOpen(false)} footer={null}>
        <Form form={storeForm} layout="vertical" onFinish={handleCreateStore}>
          <Form.Item name="name" label="门店名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="address" label="地址" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="电话" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Space.Compact block>
            <Form.Item name="openTime" label="开门时间" rules={[{ required: true }]} style={{ flex: 1, marginRight: 8 }}>
              <Input placeholder="如：06:00" />
            </Form.Item>
            <Form.Item name="closeTime" label="关门时间" rules={[{ required: true }]} style={{ flex: 1 }}>
              <Input placeholder="如：23:00" />
            </Form.Item>
          </Space.Compact>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="新增器械区" open={equipOpen} onCancel={() => setEquipOpen(false)} footer={null}>
        <Form form={equipForm} layout="vertical" onFinish={handleCreateEquipment}>
          <Form.Item name="storeId" label="门店ID">
            <Input disabled />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input placeholder="如：力量训练区A" />
          </Form.Item>
          <Form.Item name="zone" label="区域" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="力量区">力量区</Select.Option>
              <Select.Option value="有氧区">有氧区</Select.Option>
              <Select.Option value="自由重量区">自由重量区</Select.Option>
              <Select.Option value="多功能区">多功能区</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="totalSlots" label="总槽位数" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="新增体测记录" open={testOpen} onCancel={() => setTestOpen(false)} footer={null}>
        <Form form={testForm} layout="vertical" onFinish={handleCreateTest}>
          <Form.Item name="memberId" label="会员ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="storeId" label="门店ID" rules={[{ required: true }]}>
            <Select>
              {stores.map(s => (
                <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Space.Compact block>
            <Form.Item name="height" label="身高(cm)" rules={[{ required: true }]} style={{ flex: 1, marginRight: 8 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="weight" label="体重(kg)" rules={[{ required: true }]} style={{ flex: 1 }}>
              <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
            </Form.Item>
          </Space.Compact>
          <Form.Item name="bmi" label="BMI">
            <InputNumber step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="bodyFat" label="体脂率(%)">
            <InputNumber step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="muscleMass" label="肌肉量(kg)">
            <InputNumber step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="note" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="预约器械区" open={bookEquipOpen} onCancel={() => setBookEquipOpen(false)} footer={null}>
        <Form form={bookEquipForm} layout="vertical" onFinish={handleBookEquipment}>
          <Form.Item label="器械区">
            {selectedEquipment?.name} ({selectedEquipment?.zone})
          </Form.Item>
          <Form.Item name="memberId" label="会员ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="time" label="时间段" rules={[{ required: true }]}>
            <DatePicker.RangePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认预约</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title="器械区预约详情" width={520} open={equipmentDetailOpen} onClose={() => setEquipmentDetailOpen(false)}>
        {selectedEquipment && (
          <>
            <Descriptions column={1} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="名称">{selectedEquipment.name}</Descriptions.Item>
              <Descriptions.Item label="区域">{selectedEquipment.zone}</Descriptions.Item>
              <Descriptions.Item label="总槽位">{selectedEquipment.totalSlots}</Descriptions.Item>
            </Descriptions>
            <h4>预约记录</h4>
            <List
              dataSource={bookings}
              locale={{ emptyText: '暂无预约' }}
              renderItem={(b: any) => (
                <List.Item key={b.id}>
                  <List.Item.Meta
                    title={b.member?.name}
                    description={`${formatDateTime(b.startTime)} ~ ${formatDateTime(b.endTime)}`}
                  />
                </List.Item>
              )}
            />
          </>
        )}
      </Drawer>
    </div>
  );
}
