import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 开始种子数据...');

  const store1 = await prisma.store.upsert({
    where: { id: 'store-1' },
    update: {},
    create: {
      id: 'store-1',
      name: '健身旗舰店（朝阳店）',
      address: '北京市朝阳区建国路88号',
      phone: '010-88888888',
      openTime: '06:00',
      closeTime: '23:00',
    },
  });

  const store2 = await prisma.store.upsert({
    where: { id: 'store-2' },
    update: {},
    create: {
      id: 'store-2',
      name: '健身中心（海淀店）',
      address: '北京市海淀区中关村大街1号',
      phone: '010-66666666',
      openTime: '07:00',
      closeTime: '22:00',
    },
  });

  console.log('✅ 门店创建完成');

  const coach1 = await prisma.coach.upsert({
    where: { id: 'coach-1' },
    update: {},
    create: {
      id: 'coach-1',
      storeId: store1.id,
      name: '张教练',
      phone: '13800000001',
      specialty: '力量训练、塑形',
    },
  });

  const coach2 = await prisma.coach.upsert({
    where: { id: 'coach-2' },
    update: {},
    create: {
      id: 'coach-2',
      storeId: store1.id,
      name: '李教练',
      phone: '13800000002',
      specialty: '瑜伽、普拉提',
    },
  });

  const coach3 = await prisma.coach.upsert({
    where: { id: 'coach-3' },
    update: {},
    create: {
      id: 'coach-3',
      storeId: store2.id,
      name: '王教练',
      phone: '13800000003',
      specialty: '私教、拳击',
    },
  });

  console.log('✅ 教练创建完成');

  const member1 = await prisma.member.upsert({
    where: { id: 'member-1' },
    update: {},
    create: {
      id: 'member-1',
      storeId: store1.id,
      name: '王小明',
      phone: '13900000001',
      gender: '男',
      referralCode: 'GYMAAAAA1',
    },
  });

  const member2 = await prisma.member.upsert({
    where: { id: 'member-2' },
    update: {},
    create: {
      id: 'member-2',
      storeId: store1.id,
      name: '李小红',
      phone: '13900000002',
      gender: '女',
      referralCode: 'GYMAAAAA2',
      referrerId: member1.id,
    },
  });

  const member3 = await prisma.member.upsert({
    where: { id: 'member-3' },
    update: {},
    create: {
      id: 'member-3',
      storeId: store2.id,
      name: '张大伟',
      phone: '13900000003',
      gender: '男',
      referralCode: 'GYMAAAAA3',
    },
  });

  console.log('✅ 会员创建完成');

  const today = new Date();
  const endDate = new Date(today);
  endDate.setMonth(endDate.getMonth() + 12);

  await prisma.memberCard.upsert({
    where: { id: 'card-1' },
    update: {},
    create: {
      id: 'card-1',
      memberId: member1.id,
      cardType: 'TIMES',
      name: '100次卡',
      totalTimes: 100,
      remainTimes: 85,
      status: 'ACTIVE',
      price: 2980,
    },
  });

  await prisma.memberCard.upsert({
    where: { id: 'card-2' },
    update: {},
    create: {
      id: 'card-2',
      memberId: member1.id,
      cardType: 'PT',
      name: '私教30节',
      totalTimes: 30,
      remainTimes: 22,
      status: 'ACTIVE',
      price: 9000,
    },
  });

  await prisma.memberCard.upsert({
    where: { id: 'card-3' },
    update: {},
    create: {
      id: 'card-3',
      memberId: member2.id,
      cardType: 'PERIOD',
      name: '年卡',
      startDate: today,
      endDate: endDate,
      status: 'ACTIVE',
      price: 3680,
    },
  });

  await prisma.memberCard.upsert({
    where: { id: 'card-4' },
    update: {},
    create: {
      id: 'card-4',
      memberId: member3.id,
      cardType: 'PT',
      name: '私教20节',
      totalTimes: 20,
      remainTimes: 15,
      status: 'ACTIVE',
      price: 6000,
    },
  });

  console.log('✅ 会员卡创建完成');

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(dayAfter.getDate() + 2);

  await prisma.course.upsert({
    where: { id: 'course-1' },
    update: {},
    create: {
      id: 'course-1',
      storeId: store1.id,
      coachId: coach1.id,
      name: '力量塑形',
      category: '力量',
      capacity: 15,
      startTime: new Date(tomorrow.setHours(9, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(10, 0, 0, 0)),
      status: 'SCHEDULED',
      description: '全身力量训练，适合有一定基础的会员',
    },
  });

  await prisma.course.upsert({
    where: { id: 'course-2' },
    update: {},
    create: {
      id: 'course-2',
      storeId: store1.id,
      coachId: coach2.id,
      name: '流瑜伽',
      category: '瑜伽',
      capacity: 20,
      startTime: new Date(tomorrow.setHours(19, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(20, 0, 0, 0)),
      status: 'SCHEDULED',
      isTrial: true,
      description: '体验课：适合零基础会员体验',
    },
  });

  await prisma.course.upsert({
    where: { id: 'course-3' },
    update: {},
    create: {
      id: 'course-3',
      storeId: store2.id,
      coachId: coach3.id,
      name: '搏击操',
      category: '有氧',
      capacity: 25,
      startTime: new Date(dayAfter.setHours(18, 0, 0, 0)),
      endTime: new Date(dayAfter.setHours(19, 0, 0, 0)),
      status: 'SCHEDULED',
      description: '高效燃脂搏击课程',
    },
  });

  console.log('✅ 课程创建完成');

  const ptDate = new Date(today);
  ptDate.setDate(ptDate.getDate() + 3);

  await prisma.pTSchedule.upsert({
    where: { id: 'ptsched-1' },
    update: {},
    create: {
      id: 'ptsched-1',
      coachId: coach1.id,
      date: ptDate,
      startTime: '10:00',
      endTime: '11:00',
    },
  });

  await prisma.pTSchedule.upsert({
    where: { id: 'ptsched-2' },
    update: {},
    create: {
      id: 'ptsched-2',
      coachId: coach1.id,
      date: ptDate,
      startTime: '14:00',
      endTime: '15:00',
    },
  });

  await prisma.pTSchedule.upsert({
    where: { id: 'ptsched-3' },
    update: {},
    create: {
      id: 'ptsched-3',
      coachId: coach3.id,
      date: ptDate,
      startTime: '16:00',
      endTime: '17:00',
    },
  });

  console.log('✅ 私教档期创建完成');

  await prisma.equipment.upsert({
    where: { id: 'equip-1' },
    update: {},
    create: {
      id: 'equip-1',
      storeId: store1.id,
      name: '力量训练区A',
      zone: '力量区',
      totalSlots: 5,
    },
  });

  await prisma.equipment.upsert({
    where: { id: 'equip-2' },
    update: {},
    create: {
      id: 'equip-2',
      storeId: store1.id,
      name: '有氧训练区',
      zone: '有氧区',
      totalSlots: 10,
    },
  });

  await prisma.equipment.upsert({
    where: { id: 'equip-3' },
    update: {},
    create: {
      id: 'equip-3',
      storeId: store2.id,
      name: '自由重量区',
      zone: '力量区',
      totalSlots: 8,
    },
  });

  console.log('✅ 器械区创建完成');

  await prisma.coupon.upsert({
    where: { id: 'coupon-1' },
    update: {},
    create: {
      id: 'coupon-1',
      name: '新人体验券',
      type: 'FREE_COURSE',
      value: 0,
      startDate: today,
      endDate: endDate,
      totalCount: 100,
      usedCount: 5,
      isTrial: true,
      description: '可免费体验一节团课',
    },
  });

  await prisma.coupon.upsert({
    where: { id: 'coupon-2' },
    update: {},
    create: {
      id: 'coupon-2',
      name: '续卡优惠券',
      type: 'CASH',
      value: 200,
      minConsume: 2000,
      startDate: today,
      endDate: endDate,
      totalCount: 50,
      usedCount: 12,
      description: '满2000减200',
    },
  });

  console.log('✅ 优惠券创建完成');

  await prisma.checkIn.upsert({
    where: { id: 'checkin-1' },
    update: {},
    create: {
      id: 'checkin-1',
      memberId: member1.id,
      storeId: store1.id,
      memberCardId: 'card-1',
    },
  });

  await prisma.checkIn.upsert({
    where: { id: 'checkin-2' },
    update: {},
    create: {
      id: 'checkin-2',
      memberId: member2.id,
      storeId: store1.id,
      memberCardId: 'card-3',
    },
  });

  console.log('✅ 入场记录创建完成');

  console.log('🎉 种子数据完成！');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
