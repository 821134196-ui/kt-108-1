import { Layout, Menu, theme } from 'antd';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  TeamOutlined,
  CalendarOutlined,
  UserOutlined,
  ShopOutlined,
  GiftOutlined,
  BarChartOutlined,
  DashboardOutlined,
} from '@ant-design/icons';
import MemberPage from '@gym/ui-member/MemberPage';
import CoursePage from '@gym/ui-course/CoursePage';
import PTPage from '@gym/ui-pt/PTPage';
import StorePage from '@gym/ui-store/StorePage';
import MarketingPage from '@gym/ui-marketing/MarketingPage';
import ReportPage from '@gym/ui-report/ReportPage';
import DashboardPage from './pages/DashboardPage';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: <Link to="/">工作台</Link> },
  { key: '/members', icon: <TeamOutlined />, label: <Link to="/members">会员管理</Link> },
  { key: '/courses', icon: <CalendarOutlined />, label: <Link to="/courses">课程预约</Link> },
  { key: '/pt', icon: <UserOutlined />, label: <Link to="/pt">私教管理</Link> },
  { key: '/stores', icon: <ShopOutlined />, label: <Link to="/stores">门店管理</Link> },
  { key: '/marketing', icon: <GiftOutlined />, label: <Link to="/marketing">营销中心</Link> },
  { key: '/reports', icon: <BarChartOutlined />, label: <Link to="/reports">数据报表</Link> },
];

function App() {
  const location = useLocation();
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  return (
    <Layout style={{ height: '100vh' }}>
      <Sider breakpoint="lg" collapsedWidth="0">
        <div
          style={{
            height: 64,
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 'bold',
            background: 'rgba(255,255,255,0.1)',
          }}
        >
          🏋️ 健身管理系统
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          style={{ marginTop: 8 }}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, fontWeight: 600 }}>
          健身房会员与团课预约管理系统
        </Header>
        <Content style={{ margin: '16px', overflow: 'auto' }}>
          <div
            style={{
              padding: 24,
              minHeight: '100%',
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/members/*" element={<MemberPage />} />
              <Route path="/courses/*" element={<CoursePage />} />
              <Route path="/pt/*" element={<PTPage />} />
              <Route path="/stores/*" element={<StorePage />} />
              <Route path="/marketing/*" element={<MarketingPage />} />
              <Route path="/reports/*" element={<ReportPage />} />
            </Routes>
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
