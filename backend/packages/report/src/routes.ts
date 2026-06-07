import { Router } from 'express';
import { prisma, asyncHandler, ok } from '@gym/common';

export const reportRouter = Router();

reportRouter.get('/attendance', asyncHandler(async (req, res) => {
  const { storeId, startDate, endDate } = req.query;
  const where: any = {};
  if (storeId) where.storeId = storeId as string;
  if (startDate && endDate) {
    where.checkInAt = { gte: new Date(startDate as string), lte: new Date(endDate as string) };
  }
  const checkIns = await prisma.checkIn.findMany({ where, include: { member: true } });
  const uniqueMembers = new Set(checkIns.map(c => c.memberId));
  const totalMembers = await prisma.member.count(storeId ? { where: { storeId: storeId as string } } : {});
  const attendanceRate = totalMembers > 0 ? (uniqueMembers.size / totalMembers * 100).toFixed(2) : '0';

  const dailyStats: any[] = [];
  const dateMap = new Map();
  checkIns.forEach(c => {
    const date = c.checkInAt.toISOString().split('T')[0];
    dateMap.set(date, (dateMap.get(date) || 0) + 1);
  });
  dateMap.forEach((count, date) => {
    dailyStats.push({ date, count });
  });
  dailyStats.sort((a, b) => a.date.localeCompare(b.date));

  ok(res, {
    totalCheckIns: checkIns.length,
    uniqueMembers: uniqueMembers.size,
    totalMembers,
    attendanceRate: parseFloat(attendanceRate),
    dailyStats,
  });
}));

reportRouter.get('/course-fill-rate', asyncHandler(async (req, res) => {
  const { storeId, startDate, endDate } = req.query;
  const where: any = { status: { not: 'CANCELLED' } };
  if (storeId) where.storeId = storeId as string;
  if (startDate && endDate) {
    where.startTime = { gte: new Date(startDate as string), lte: new Date(endDate as string) };
  }
  const courses = await prisma.course.findMany({
    where,
    include: { bookings: true, coach: true, store: true },
  });

  const courseStats = courses.map(course => {
    const confirmed = course.bookings.filter(b => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED).length;
    const fillRate = course.capacity > 0 ? (confirmed / course.capacity * 100).toFixed(2) : '0';
    return {
      id: course.id,
      name: course.name,
      coach: course.coach?.name,
      store: course.store?.name,
      startTime: course.startTime,
      capacity: course.capacity,
      booked: confirmed,
      fillRate: parseFloat(fillRate),
    };
  });

  const totalCapacity = courses.reduce((s, c) => s + c.capacity, 0);
  const totalBooked = courseStats.reduce((s, c) => s + c.booked, 0);
  const overallRate = totalCapacity > 0 ? (totalBooked / totalCapacity * 100).toFixed(2) : '0';

  ok(res, {
    totalCourses: courses.length,
    totalCapacity,
    totalBooked,
    overallFillRate: parseFloat(overallRate),
    courseStats,
  });
}));

reportRouter.get('/renewal-rate', asyncHandler(async (req, res) => {
  const { storeId } = req.query;
  const memberWhere: any = {};
  if (storeId) memberWhere.storeId = storeId as string;

  const cards = await prisma.memberCard.findMany({
    where: storeId ? { member: { storeId: storeId as string } } : {},
    include: { renewals: true, member: true },
  });

  const renewedCards = cards.filter(c => c.renewals.length > 0);
  const renewalRate = cards.length > 0 ? (renewedCards.length / cards.length * 100).toFixed(2) : '0';

  const expiredOrUsedUp = cards.filter(c =>
    c.status === 'EXPIRED' || c.status === CardStatus.USED_UP
  );
  const renewedAfterExpire = expiredOrUsedUp.filter(c => c.renewals.length > 0);
  const rescueRate = expiredOrUsedUp.length > 0 ? (renewedAfterExpire.length / expiredOrUsedUp.length * 100).toFixed(2) : '0';

  ok(res, {
    totalCards: cards.length,
    renewedCards: renewedCards.length,
    renewalRate: parseFloat(renewalRate),
    expiredCards: expiredOrUsedUp.length,
    renewedAfterExpire: renewedAfterExpire.length,
    rescueRate: parseFloat(rescueRate),
  });
}));

reportRouter.get('/overview', asyncHandler(async (req, res) => {
  const { storeId } = req.query;
  const where = storeId ? { storeId: storeId as string } : {};

  const [totalMembers, totalCourses, activeCards, totalCoupons, coaches] = await Promise.all([
    prisma.member.count({ where }),
    prisma.course.count({ where }),
    prisma.memberCard.count({ where: storeId ? { member: { storeId: storeId as string } } : {} }),
    prisma.coupon.count(),
    prisma.coach.count({ where }),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayCheckIns = await prisma.checkIn.count({
    where: { ...(storeId ? { storeId: storeId as string } : {}), checkInAt: { gte: today, lt: tomorrow } },
  });

  const todayCourses = await prisma.course.findMany({
    where: { ...(storeId ? { storeId: storeId as string } : {}), startTime: { gte: today, lt: tomorrow } },
    include: { _count: { select: { bookings: true } } },
  });

  ok(res, {
    totalMembers,
    totalCourses,
    activeCards,
    totalCoupons,
    coaches,
    todayCheckIns,
    todayCourses: todayCourses.length,
  });
}));
