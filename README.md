# 🏋️ 健身房会员与团课预约管理系统

全栈多模块工程，包含会员管理、课程预约、私教、门店、营销、报表六大模块。

## 📁 项目结构

```
kt-108-1/
├── backend/                          # 后端（Node.js + TypeScript + Express + Prisma）
│   ├── packages/
│   │   ├── common/                   # 公共模块（Prisma、错误处理、工具）
│   │   ├── member/                   # 会员模块（卡种、续费、冻结、入场核销）
│   │   ├── course/                   # 课程预约模块（团课、教练、候补、取消惩罚）
│   │   ├── pt/                       # 私教模块（档期、一对一预约、课时扣减）
│   │   ├── store/                    # 门店模块（多门店、器械区预约、体测）
│   │   ├── marketing/                # 营销模块（体验课、邀请有礼、优惠券）
│   │   └── report/                   # 报表模块（出勤率、满员率、续费率）
│   ├── server/                       # Express 服务器入口
│   └── prisma/                       # 数据库 Schema 和种子数据
└── frontend/                         # 前端（React + TypeScript + Vite + Ant Design）
    ├── packages/
    │   ├── ui-common/                # 前端公共模块（API、工具）
    │   ├── ui-member/                # 会员管理页面
    │   ├── ui-course/                # 课程预约页面
    │   ├── ui-pt/                    # 私教管理页面
    │   ├── ui-store/                 # 门店管理页面
    │   ├── ui-marketing/             # 营销中心页面
    │   └── ui-report/                # 数据报表页面
    └── app/                          # Vite 主应用
```

## 🚀 快速启动

### 1. 启动后端

```bash
cd backend

# 安装依赖
npm install

# 初始化数据库（首次运行）
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed

# 启动开发服务器（端口 3001）
npm run dev:server
```

后端 API 地址: http://localhost:3001/api

健康检查: http://localhost:3001/api/health

### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器（端口 5173）
npm run dev
```

前端地址: http://localhost:5173

## 📡 API 接口总览

### 会员模块 `/api/members`
| Method | Path | 说明 |
|--------|------|------|
| GET    | / | 会员列表（支持 keyword, storeId 筛选） |
| GET    | /:id | 会员详情 |
| POST   | / | 新增会员 |
| PUT    | /:id | 更新会员 |
| POST   | /cards | 新增会员卡 |
| GET    | /:id/cards | 会员卡片列表 |
| POST   | /cards/:cardId/renew | 续费 |
| POST   | /cards/:cardId/freeze | 冻结 |
| POST   | /cards/:cardId/unfreeze | 解冻 |
| POST   | /checkin | 入场核销 |
| GET    | /:id/checkins | 入场记录 |

### 课程预约模块 `/api/courses`
| Method | Path | 说明 |
|--------|------|------|
| GET    | / | 课程列表（支持 storeId, coachId, date 筛选） |
| GET    | /:id | 课程详情 |
| POST   | / | 新增课程 |
| PUT    | /:id | 更新课程状态 |
| GET    | /coaches | 教练列表 |
| POST   | /coaches | 新增教练 |
| POST   | /book | 预约课程（自动候补） |
| POST   | /bookings/:id/cancel | 取消预约（2小时内惩罚） |
| GET    | /member/:memberId/bookings | 会员预约记录 |

### 私教模块 `/api/pt`
| Method | Path | 说明 |
|--------|------|------|
| GET    | / /schedules | 教练档期 |
| POST   | / /schedules | 新增档期 |
| PUT    | / /schedules/:id | 更新档期状态 |
| POST   | / /book | 预约私教课（自动扣课时） |
| GET    | / /sessions | 私教课程列表 |
| POST   | / /sessions/:id/complete | 完成课程 |
| POST   | / /sessions/:id/cancel | 取消（退还课时） |

### 门店模块 `/api/stores`
| Method | Path | 说明 |
|--------|------|------|
| GET    | / | 门店列表 |
| GET    | /:id | 门店详情 |
| POST   | / | 新增门店 |
| PUT    | /:id | 更新门店 |
| GET    | /:id/equipment | 器械区列表 |
| POST   | / /equipment | 新增器械区 |
| POST   | / /equipment/book | 预约器械区 |
| GET    | / /equipment/:id/bookings | 器械区预约 |
| POST   | / /bodytest | 新增体测记录 |
| GET    | / /member/:memberId/bodytests | 会员体测记录 |

### 营销模块 `/api/marketing`
| Method | Path | 说明 |
|--------|------|------|
| GET    | / /coupons | 优惠券列表 |
| POST   | / /coupons | 新增优惠券 |
| POST   | / /coupons/:id/issue | 发放优惠券给会员 |
| GET    | / / /members/:memberId/coupons | 会员优惠券 |
| POST   | / / /coupons/use/:memberCouponId | 使用优惠券 |
| GET    | / / /referrals | 邀请关系 |
| POST   | / / /invite/use | 使用邀请码 |
| GET    | / / /trial-courses | 体验课列表 |

### 报表模块 `/api/reports`
| Method | Path | 说明 |
|--------|------|------|
| GET    | / /overview | 工作台概览数据 |
| GET    | / /attendance | 出勤率统计 |
| GET    | / /course-fill-rate | 课程满员率 |
| GET    | / /renewal-rate | 续费率统计 |

## 🗄️ 数据库模型

- **Store** 门店 - 多门店支持
- **Member** 会员 - 基本信息 + 邀请码 + 邀请关系
- **MemberCard** 会员卡 - 次卡/期卡/私教卡，支持续费、冻结
- **Coach** 教练 - 所属门店、专长
- **Course** 团课 - 容量、候补、体验课标志
- **CourseBooking** 课程预约 - 候补队列、取消惩罚
- **PTSchedule** 私教档期、PTSession 私教课程
- **Equipment** 器械区 + EquipmentBooking 预约
- **BodyTest** 体测记录
- **Coupon** + MemberCoupon 优惠券体系
- **CheckIn** 入场核销记录

## ✨ 核心特性

1. **会员卡体系**：次卡、期卡、私教卡三种卡种，支持续费、冻结/解冻
2. **智能候补**：课程满员后自动进入候补队列，有人取消自动递补
3. **取消惩罚**：开课前2小时内取消扣1次，超时未取消视为NO_SHOW
4. **课时扣减**：私教课预约自动扣减私教卡课时，取消自动退还
5. **多门店**：支持多门店数据隔离
6. **器械区预约**：按时间段预约，支持多槽位
7. **营销工具**：优惠券、邀请有礼、体验课三位一体
8. **数据报表**：出勤率、课程满员率、续费率可视化
