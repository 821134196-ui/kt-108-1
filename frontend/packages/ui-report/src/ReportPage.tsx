import { useEffect, useState } from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  DatePicker,
  Select,
  Space,
  Table,
  Button,
  Progress,
  Tag,
  Spin,
  message,
  Tabs,
} from 'antd';
import {
  UserOutlined,
  CalendarOutlined,
  RiseOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { api, formatDate } from '@gym/ui-common';

const { RangePicker } = DatePicker;

export default function ReportPage() {
  const [loading, setLoading] = useState(false);
  const [storeId, setStoreId] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<any>(null);
  const [attendance, setAttendance] = useState<any>(null);
  const [fillRate, setFillRate] = useState<any>(null);
  const [renewal, setRenewal] = useState<any>(null);
  const [stores, setStores] = useState<any[]>([]);

  const loadStores = async () => {
    const res: any = await api.get('/stores');
    setStores(res.data);
  };

  useEffect(() => {
    loadStores();
  }, []);

  const params = () => {
    const p: any = {};
    if (storeId) p.storeId = storeId;
    if (dateRange && dateRange.length === 2) {
      p.startDate = dateRange[0].toISOString();
      p.endDate = dateRange[1].toISOString();
    }
    return p;
  };

  const loadAll = () => {
    setLoading(true);
    const p = params();
    Promise.all([
      api.get('/reports/attendance', { params: p }),
      api.get('/reports/course-fill-rate', { params: p }),
      api.get('/reports/renewal-rate', { params: p }),
    ]).then((res: any[]) => {
      const [aRes, fRes, rRes] = res;
      setAttendance(aRes.data);
      setFillRate(fRes.data);
      setRenewal(rRes.data);
    }).catch(() => message.error('获取报表数据失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, [storeId, dateRange]);

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select
            placeholder="选择门店"
            allowClear
            style={{ width: 200 }}
            value={storeId}
            onChange={setStoreId}
          >
            {stores.map(s => (
              <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
            ))}
          </Select>
          <RangePicker value={dateRange} onChange={setDateRange} />
          <Button type="primary" icon={<BarChartOutlined />} onClick={loadAll}>
            刷新数据
          </Button>
        </Space>
      </Card>

      <Spin spinning={loading}>
        <Tabs
          defaultActiveKey="attendance"
          items={[
            {
              key: 'attendance',
              label: '出勤率',
              children: (
                <div>
                  <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="总入场次数"
                          value={attendance?.totalCheckIns || 0}
                          prefix={<UserOutlined />}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="到店会员数"
                          value={attendance?.uniqueMembers || 0}
                          prefix={<UserOutlined />}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="出勤率"
                          value={attendance?.attendanceRate || 0}
                          suffix="%"
                          valueStyle={{ color: attendance && attendance.attendanceRate >= 60 ? '#3f8600' : '#cf1322' }}
                          prefix={<RiseOutlined />}
                        />
                      </Card>
                    </Col>
                  </Row>
                  <Card title="每日入场统计">
                    <Table
                      rowKey="date"
                      dataSource={attendance?.dailyStats || []}
                      pagination={false}
                      columns={[
                        { title: '日期', dataIndex: 'date', key: 'date' },
                        { title: '入场人次', dataIndex: 'count', key: 'count' },
                        {
                          title: '可视化',
                          key: 'bar',
                          render: (_, r: any) => {
                            const max = Math.max(...(attendance?.dailyStats || []).map((d: any) => d.count), 1);
                            return <Progress percent={Math.round(r.count / max * 100)} showInfo={false} size="small" />;
                          },
                        },
                      ]}
                    />
                  </Card>
                </div>
              ),
            },
            {
              key: 'fill',
              label: '课程满员率',
              children: (
                <div>
                  <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="课程总数"
                          value={fillRate?.totalCourses || 0}
                          prefix={<CalendarOutlined />}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="总预约数"
                          value={fillRate?.totalBooked || 0}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={8}>
                      <Card>
                        <Statistic
                          title="整体满员率"
                          value={fillRate?.overallFillRate || 0}
                          suffix="%"
                          valueStyle={{ color: '#1677ff' }}
                          prefix={<RiseOutlined />}
                        />
                      </Card>
                    </Col>
                  </Row>
                  <Card title="各课程满员情况">
                    <Table
                      rowKey="id"
                      dataSource={fillRate?.courseStats || []}
                      pagination={{ pageSize: 10 }}
                      columns={[
                        { title: '课程', dataIndex: 'name', key: 'name' },
                        { title: '教练', dataIndex: 'coach', key: 'coach' },
                        { title: '门店', dataIndex: 'store', key: 'store' },
                        { title: '时间', key: 'time', render: (_, r: any) => formatDate(r.startTime) },
                        {
                          title: '预约情况',
                          key: 'cap',
                          render: (_, r: any) => `${r.booked}/${r.capacity}`,
                        },
                        {
                          title: '满员率',
                          key: 'rate',
                          render: (_, r: any) => (
                            <Progress
                              percent={r.fillRate}
                              status={r.fillRate >= 100 ? 'success' : r.fillRate >= 80 ? 'active' : 'normal'}
                            />
                          ),
                        },
                      ]}
                    />
                  </Card>
                </div>
              ),
            },
            {
              key: 'renewal',
              label: '续费率',
              children: (
                <div>
                  <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={6}>
                      <Card>
                        <Statistic title="会员卡总数" value={renewal?.totalCards || 0} />
                      </Card>
                    </Col>
                    <Col xs={24} sm={6}>
                      <Card>
                        <Statistic title="已续费卡数" value={renewal?.renewedCards || 0} />
                      </Card>
                    </Col>
                    <Col xs={24} sm={6}>
                      <Card>
                        <Statistic
                          title="续费率"
                          value={renewal?.renewalRate || 0}
                          suffix="%"
                          valueStyle={{ color: '#3f8600' }}
                        />
                      </Card>
                    </Col>
                    <Col xs={24} sm={6}>
                      <Card>
                        <Statistic
                          title="到期挽回率"
                          value={renewal?.rescueRate || 0}
                          suffix="%"
                          valueStyle={{ color: '#1677ff' }}
                        />
                      </Card>
                    </Col>
                  </Row>
                  <Card title="数据说明">
                    <ul style={{ paddingLeft: 20, lineHeight: 2 }}>
                      <li>会员卡总数：系统内所有会员卡</li>
                      <li>已续费卡数：存在续费记录的会员卡数量</li>
                      <li><Tag color="green">续费率</Tag>：已续费卡数 / 会员卡总数</li>
                      <li>到期/用完卡：状态为 EXPIRED 或 USED_UP 的卡</li>
                      <li><Tag color="blue">到期挽回率</Tag>：到期后仍续费的卡 / 到期卡总数</li>
                    </ul>
                  </Card>
                </div>
              ),
            },
          ]}
        />
      </Spin>
    </div>
  );
}
