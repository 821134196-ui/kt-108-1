import { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Input,
  Space,
  Modal,
  Form,
  Select,
  InputNumber,
  DatePicker,
  Tag,
  Drawer,
  Descriptions,
  List,
  message,
  Popconfirm,
  Card,
  Tabs,
} from 'antd';
import { PlusOutlined, SearchOutlined, CheckCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { api, CardTypeMap, CardStatusMap, formatDateTime, formatDate } from '@gym/ui-common';

interface Member {
  id: string;
  name: string;
  phone: string;
  gender?: string;
  referralCode: string;
  cards: any[];
  store: any;
  createdAt: string;
}

interface MemberCard {
  id: string;
  cardType: string;
  name: string;
  status: string;
  totalTimes?: number;
  remainTimes?: number;
  startDate?: string;
  endDate?: string;
  price: number;
  renewals: any[];
  freezes: any[];
}

export default function MemberPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [cards, setCards] = useState<MemberCard[]>([]);
  const [cardForm] = Form.useForm();
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [renewModalOpen, setRenewModalOpen] = useState(false);
  const [freezeModalOpen, setFreezeModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<MemberCard | null>(null);
  const [memberForm] = Form.useForm();
  const [renewForm] = Form.useForm();
  const [freezeForm] = Form.useForm();
  const [checkinModalOpen, setCheckinModalOpen] = useState(false);
  const [checkinForm] = Form.useForm();

  const loadMembers = () => {
    setLoading(true);
    api.get('/members', { params: { keyword } })
      .then((res: any) => setMembers(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMembers();
  }, [keyword]);

  const handleCreateMember = async (values: any) => {
    try {
      await api.post('/members', { ...values, birthDate: values.birthDate ? values.birthDate.toISOString() : null });
      message.success('会员创建成功');
      setCreateOpen(false);
      memberForm.resetFields();
      loadMembers();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const openDetail = async (member: Member) => {
    setCurrentMember(member);
    setDetailOpen(true);
    const res = await api.get(`/members/${member.id}/cards`);
    setCards(res.data);
  };

  const handleCreateCard = async (values: any) => {
    try {
      await api.post('/members/cards', {
        memberId: currentMember?.id,
        ...values,
        startDate: values.startDate ? values.startDate.toISOString() : null,
        endDate: values.endDate ? values.endDate.toISOString() : null,
      });
      message.success('会员卡创建成功');
      setCardModalOpen(false);
      cardForm.resetFields();
      if (currentMember) openDetail(currentMember);
    } catch (e: any) {
      message.error(e?.response?.data?.error || '创建失败');
    }
  };

  const handleRenew = async (values: any) => {
    try {
      await api.post(`/members/cards/${selectedCard?.id}/renew`, values);
      message.success('续费成功');
      setRenewModalOpen(false);
      renewForm.resetFields();
      if (currentMember) openDetail(currentMember);
    } catch (e: any) {
      message.error(e?.response?.data?.error || '续费失败');
    }
  };

  const handleFreeze = async (values: any) => {
    try {
      await api.post(`/members/cards/${selectedCard?.id}/freeze`, {
        startDate: values.range[0].toISOString(),
        endDate: values.range[1].toISOString(),
        reason: values.reason,
      });
      message.success('冻结成功');
      setFreezeModalOpen(false);
      freezeForm.resetFields();
      if (currentMember) openDetail(currentMember);
    } catch (e: any) {
      message.error(e?.response?.data?.error || '冻结失败');
    }
  };

  const handleUnfreeze = async (card: MemberCard) => {
    try {
      await api.post(`/members/cards/${card.id}/unfreeze`);
      message.success('解冻成功');
      if (currentMember) openDetail(currentMember);
    } catch (e: any) {
      message.error(e?.response?.data?.error || '解冻失败');
    }
  };

  const handleCheckIn = async (values: any) => {
    try {
      await api.post('/members/checkin', values);
      message.success('入场核销成功');
      setCheckinModalOpen(false);
      checkinForm.resetFields();
      loadMembers();
    } catch (e: any) {
      message.error(e?.response?.data?.error || '核销失败');
    }
  };

  const memberColumns: ColumnsType<Member> = [
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { title: '手机号', dataIndex: 'phone', key: 'phone' },
    { title: '性别', dataIndex: 'gender', key: 'gender' },
    { title: '门店', dataIndex: ['store', 'name'], key: 'store' },
    { title: '邀请码', dataIndex: 'referralCode', key: 'referralCode' },
    {
      title: '卡数量',
      key: 'cards',
      render: (_, r) => r.cards?.length || 0,
    },
    { title: '注册时间', key: 'createdAt', render: (_, r) => formatDateTime(r.createdAt) },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openDetail(record)}>详情</Button>
          <Button size="small" icon={<CheckCircleOutlined />} onClick={() => {
            setCurrentMember(record);
            checkinForm.setFieldsValue({ memberId: record.id, storeId: record.store?.id });
            setCheckinModalOpen(true);
          }}>入场核销</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card>
        <Space style={{ marginBottom: 16 }}>
          <Input
            placeholder="搜索姓名/手机号"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{ width: 240 }}
            allowClear
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            新增会员
          </Button>
        </Space>

        <Table<Member>
          loading={loading}
          columns={memberColumns}
          dataSource={members}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal title="新增会员" open={createOpen} onCancel={() => setCreateOpen(false)} footer={null}>
        <Form form={memberForm} layout="vertical" onFinish={handleCreateMember}>
          <Form.Item name="storeId" label="门店" rules={[{ required: true }]}>
            <Select placeholder="请选择门店">
              {members.map((m) => m.store).filter(Boolean).filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i).map((s) => (
                <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="手机号" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="gender" label="性别">
            <Select>
              <Select.Option value="男">男</Select.Option>
              <Select.Option value="女">女</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="birthDate" label="出生日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title="会员详情" width={640} open={detailOpen} onClose={() => setDetailOpen(false)}>
        {currentMember && (
          <Tabs
            defaultActiveKey="info"
            items={[
              {
                key: 'info',
                label: '基本信息',
                children: (
                  <Descriptions column={1} bordered size="small">
                    <Descriptions.Item label="姓名">{currentMember.name}</Descriptions.Item>
                    <Descriptions.Item label="手机号">{currentMember.phone}</Descriptions.Item>
                    <Descriptions.Item label="性别">{currentMember.gender || '-'}</Descriptions.Item>
                    <Descriptions.Item label="门店">{currentMember.store?.name}</Descriptions.Item>
                    <Descriptions.Item label="邀请码">{currentMember.referralCode}</Descriptions.Item>
                    <Descriptions.Item label="注册时间">{formatDateTime(currentMember.createdAt)}</Descriptions.Item>
                  </Descriptions>
                ),
              },
              {
                key: 'cards',
                label: `会员卡 (${cards.length})`,
                children: (
                  <div>
                    <Button type="primary" size="small" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => setCardModalOpen(true)}>
                      新增会员卡
                    </Button>
                    <List
                      dataSource={cards}
                      renderItem={(card) => (
                        <List.Item key={card.id}>
                          <List.Item.Meta
                            title={
                              <Space>
                                <strong>{card.name}</strong>
                                <Tag color={card.status === 'ACTIVE' ? 'green' : card.status === 'FROZEN' ? 'orange' : 'red'}>
                                  {CardStatusMap[card.status]}
                                </Tag>
                                <Tag>{CardTypeMap[card.cardType]}</Tag>
                              </Space>
                            }
                            description={
                              <div>
                                {card.cardType === 'TIMES' && (
                                  <div>剩余次数：{card.remainTimes} / {card.totalTimes}</div>
                                )}
                                {card.cardType === 'PERIOD' && (
                                  <div>有效期：{formatDate(card.startDate!)} ~ {formatDate(card.endDate!)}</div>
                                )}
                                {card.cardType === 'PT' && (
                                  <div>剩余私教课：{card.remainTimes} / {card.totalTimes}</div>
                                )}
                                <div>价格：¥{card.price}</div>
                                <Space style={{ marginTop: 8 }}>
                                  <Button size="small" onClick={() => {
                                    setSelectedCard(card);
                                    renewForm.resetFields();
                                    setRenewModalOpen(true);
                                  }}>续费</Button>
                                  {card.status === 'ACTIVE' && (
                                    <Button size="small" onClick={() => {
                                      setSelectedCard(card);
                                      freezeForm.resetFields();
                                      setFreezeModalOpen(true);
                                    }}>冻结</Button>
                                  )}
                                  {card.status === 'FROZEN' && (
                                    <Popconfirm title="确认解冻?" onConfirm={() => handleUnfreeze(card)}>
                                      <Button size="small" type="primary">解冻</Button>
                                    </Popconfirm>
                                  )}
                                </Space>
                              </div>
                            }
                          />
                        </List.Item>
                      )}
                    />
                  </div>
                ),
              },
            ]}
          />
        )}
      </Drawer>

      <Modal title="新增会员卡" open={cardModalOpen} onCancel={() => setCardModalOpen(false)} footer={null}>
        <Form form={cardForm} layout="vertical" onFinish={handleCreateCard}>
          <Form.Item name="cardType" label="卡种" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="TIMES">次卡</Select.Option>
              <Select.Option value="PERIOD">期卡</Select.Option>
              <Select.Option value="PT">私教卡</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="name" label="卡名称" rules={[{ required: true }]}>
            <Input placeholder="如：100次卡" />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(p, c) => p.cardType !== c.cardType}>
            {({ getFieldValue }) => {
              const type = getFieldValue('cardType');
              return (
                <>
                  {(type === 'TIMES' || type === 'PT') && (
                    <Form.Item name="totalTimes" label="总次数" rules={[{ required: true }]}>
                      <InputNumber min={1} style={{ width: '100%' }} />
                    </Form.Item>
                  )}
                  {type === 'PERIOD' && (
                    <>
                      <Form.Item name="startDate" label="开始日期" rules={[{ required: true }]}>
                        <DatePicker style={{ width: '100%' }} />
                      </Form.Item>
                      <Form.Item name="endDate" label="结束日期" rules={[{ required: true }]}>
                        <DatePicker style={{ width: '100%' }} />
                      </Form.Item>
                    </>
                  )}
                </>
              );
            }}
          </Form.Item>
          <Form.Item name="price" label="价格" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="续费" open={renewModalOpen} onCancel={() => setRenewModalOpen(false)} footer={null}>
        <Form form={renewForm} layout="vertical" onFinish={handleRenew}>
          <Form.Item name="price" label="续费金额" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          {selectedCard?.cardType === 'PERIOD' && (
            <Form.Item name="addDays" label="延长天数" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
          )}
          {(selectedCard?.cardType === 'TIMES' || selectedCard?.cardType === 'PT') && (
            <Form.Item name="addTimes" label="增加次数" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
          )}
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认续费</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="冻结会员卡" open={freezeModalOpen} onCancel={() => setFreezeModalOpen(false)} footer={null}>
        <Form form={freezeForm} layout="vertical" onFinish={handleFreeze}>
          <Form.Item name="range" label="冻结时间段" rules={[{ required: true }]}>
            <DatePicker.RangePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reason" label="冻结原因">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>确认冻结</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="入场核销" open={checkinModalOpen} onCancel={() => setCheckinModalOpen(false)} footer={null}>
        <Form form={checkinForm} layout="vertical" onFinish={handleCheckIn}>
          <Form.Item name="memberId" label="会员ID">
            <Input disabled />
          </Form.Item>
          <Form.Item name="storeId" label="门店ID">
            <Input disabled />
          </Form.Item>
          <Form.Item name="memberCardId" label="使用会员卡 (可选)">
            <Select allowClear placeholder="不选择则仅记录入场">
              {cards.filter(c => c.status === 'ACTIVE').map(c => (
                <Select.Option key={c.id} value={c.id}>{c.name} - {CardTypeMap[c.cardType]}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block icon={<CheckCircleOutlined />}>确认入场</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
