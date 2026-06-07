import { Router } from 'express';
import { prisma, asyncHandler, ok, AppError } from '@gym/common';

export const courseRouter = Router();

courseRouter.get('/coaches', asyncHandler(async (req, res) => {
  const { storeId } = req.query;
  const where: any = {};
  if (storeId) where.storeId = storeId as string;
  const coaches = await prisma.coach.findMany({ where, include: { store: true } });
  ok(res, coaches);
}));

courseRouter.post('/coaches', asyncHandler(async (req, res) => {
  const { storeId, name, phone, specialty } = req.body;
  const coach = await prisma.coach.create({ data: { storeId, name, phone, specialty } });
  ok(res, coach, '教练创建成功');
}));

courseRouter.get('/', asyncHandler(async (req, res) => {
  const { storeId, coachId, date, status, isTrial } = req.query;
  const where: any = {};
  if (storeId) where.storeId = storeId as string;
  if (coachId) where.coachId = coachId as string;
  if (status) where.status = status as any;
  if (isTrial !== undefined) where.isTrial = isTrial === 'true';
  if (date) {
    const d = new Date(date as string);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    where.startTime = { gte: d, lt: next };
  }
  const courses = await prisma.course.findMany({
    where,
    include: { coach: true, store: true, bookings: { include: { member: true } } },
    orderBy: { startTime: 'asc' },
  });
  ok(res, courses);
}));

courseRouter.get('/:id', asyncHandler(async (req, res) => {
  const course = await prisma.course.findUnique({
    where: { id: req.params.id },
    include: { coach: true, store: true, bookings: { include: { member: true } } },
  });
  if (!course) throw new AppError('课程不存在', 404);
  ok(res, course);
}));

courseRouter.post('/', asyncHandler(async (req, res) => {
  const { storeId, coachId, name, category, capacity, startTime, endTime, isTrial, description } = req.body;
  const course = await prisma.course.create({
    data: {
      storeId, coachId, name, category, capacity,
      startTime: new Date(startTime), endTime: new Date(endTime),
      isTrial: !!isTrial, description,
    },
  });
  ok(res, course, '课程创建成功');
}));

courseRouter.put('/:id', asyncHandler(async (req, res) => {
  const { status } = req.body;
  const course = await prisma.course.update({
    where: { id: req.params.id },
    data: { status: status as string },
  });
  ok(res, course, '课程已更新');
}));

courseRouter.post('/book', asyncHandler(async (req, res) => {
  const { memberId, courseId } = req.body;
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { bookings: true },
  });
  if (!course) throw new AppError('课程不存在', 404);
  if (course.status !== 'SCHEDULED') throw new AppError('课程不可预约');

  const existing = await prisma.courseBooking.findFirst({
    where: { memberId, courseId, status: { in: ['CONFIRMED', 'WAITLIST'] } },
  });
  if (existing) throw new AppError('您已预约该课程');

  const confirmedCount = course.bookings.filter(b => b.status === 'CONFIRMED').length;
  let status: string = 'CONFIRMED';
  let waitlistPos: number | null = null;

  if (confirmedCount >= course.capacity) {
    const waitlistCount = course.bookings.filter(b => b.status === 'WAITLIST').length;
    status = 'WAITLIST';
    waitlistPos = waitlistCount + 1;
  }

  if (!course.isTrial) {
    const activeCard = await prisma.memberCard.findFirst({
      where: {
        memberId, status: 'ACTIVE',
        cardType: { in: [CardType.TIMES, 'PERIOD'] },
      },
    });
    if (!activeCard) throw new AppError('没有可用的会员卡');
  }

  const booking = await prisma.courseBooking.create({
    data: { memberId, courseId, status, waitlistPos },
  });
  ok(res, { booking, status }, status === 'WAITLIST' ? '已加入候补队列' : '预约成功');
}));

courseRouter.post('/bookings/:id/cancel', asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const booking = await prisma.courseBooking.findUnique({
    where: { id: req.params.id },
    include: { course: true },
  });
  if (!booking) throw new AppError('预约不存在', 404);
  if (booking.status !== 'CONFIRMED' && booking.status !== 'WAITLIST') {
    throw new AppError('该预约不可取消');
  }

  const now = new Date();
  const courseStart = new Date(booking.course.startTime);
  const hoursDiff = (courseStart.getTime() - now.getTime()) / (1000 * 60 * 60);
  let penaltyApplied = false;
  if (hoursDiff < 2 && booking.status === 'CONFIRMED') {
    penaltyApplied = true;
    const activeCard = await prisma.memberCard.findFirst({
      where: { memberId: booking.memberId, cardType: CardType.TIMES, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
    if (activeCard && activeCard.remainTimes !== null && activeCard.remainTimes > 0) {
      await prisma.memberCard.update({
        where: { id: activeCard.id },
        data: { remainTimes: { decrement: 1 } },
      });
    }
  }

  const updated = await prisma.courseBooking.update({
    where: { id: req.params.id },
    data: { status: BookingStatus.CANCELLED, cancelledAt: now, cancelReason: reason, penaltyApplied },
  });

  if (booking.status === 'CONFIRMED') {
    const nextWaitlist = await prisma.courseBooking.findFirst({
      where: { courseId: booking.courseId, status: 'WAITLIST' },
      orderBy: { waitlistPos: 'asc' },
    });
    if (nextWaitlist) {
      await prisma.courseBooking.update({
        where: { id: nextWaitlist.id },
        data: { status: 'CONFIRMED', waitlistPos: null },
      });
      await prisma.courseBooking.updateMany({
        where: { courseId: booking.courseId, status: 'WAITLIST', waitlistPos: { gt: 0 } },
        data: { waitlistPos: { decrement: 1 } },
      });
    }
  }

  ok(res, updated, penaltyApplied ? '取消成功，已扣除1次作为惩罚' : '取消成功');
}));

courseRouter.get('/member/:memberId/bookings', asyncHandler(async (req, res) => {
  const bookings = await prisma.courseBooking.findMany({
    where: { memberId: req.params.memberId },
    include: { course: { include: { coach: true, store: true } } },
    orderBy: { bookedAt: 'desc' },
  });
  ok(res, bookings);
}));
