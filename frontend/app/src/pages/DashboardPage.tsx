import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Spin, message } from 'antd';
import {
  TeamOutlined,
  CalendarOutlined,
  CreditCardOutlined,
  UserOutlined,
  GiftOutlined,
  CheckCircleOutlined,
  ScheduleOutlined,
} from '@ant-design/icons';
import { api } from '@gym/ui-common';

interface Overview {
  totalMembers: number;
  totalCourses: number;
  activeCards: number;
  totalCoupons: number;
  coaches: number;
  todayCheckIns: number;
  todayCourses: number;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    api.get('/reports/overview')
      .then((res: any) => {
        setData(res.data);
      })
      .catch(() => message.error('获取数据失败'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin />;

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>📊 工作台概览</h2>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title="会员总数" value={data?.totalMembers || 0} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title="课程总数" value={data?.totalCourses || 0} prefix={<CalendarOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title="活跃会员卡" value={data?.activeCards || 0} prefix={<CreditCardOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title="教练总数" value={data?.coaches || 0} prefix={<UserOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title="今日入场" value={data?.todayCheckIns || 0} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title="今日课程" value={data?.todayCourses || 0} prefix={<ScheduleOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
