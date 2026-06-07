import { Router } from 'express';
import { prisma, asyncHandler, ok, AppError } from '@gym/common';

export const ptRouter = Router();

ptRouter.get('/schedules', asyncHandler(async (req, res) => {
  const { coachId, date } = req.query;
  const where: any = {};
  if (coachId) where.coachId = coachId as string;
  if (date) {
    const d = new Date(date as string);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    where.date = { gte: d, lt: next };
  }
  const schedules = await prisma.pTSchedule.findMany({
    where,
    include: { coach: true, session: { include: { member: true } } },
    orderBy: [{ date: 'asc' }],
  });
  ok(res, schedules);
}));

ptRouter.post('/schedules', asyncHandler(async (req, res) => {
  const { coachId, date, startTime, endTime } = req.body;
  const schedule = await prisma.pTSchedule.create({
    data: { coachId, date: new Date(date), startTime, endTime },
  });
  ok(res, schedule, '档期创建成功');
}));

ptRouter.put('/schedules/:id', asyncHandler(async (req, res) => {
  const { status } = req.body;
  const schedule = await prisma.pTSchedule.update({
    where: { id: req.params.id },
    data: { status: status as string },
  });
  ok(res, schedule, '档期已更新');
}));

ptRouter.post('/book', asyncHandler(async (req, res) => {
  const { scheduleId, memberId, note } = req.body;
  const schedule = await prisma.pTSchedule.findUnique({ where: { id: scheduleId } });
  if (!schedule) throw new AppError('档期不存在', 404);
  if (schedule.status !== 'AVAILABLE') throw new AppError('该档期不可预约');

  const ptCard = await prisma.memberCard.findFirst({
    where: { memberId, cardType: 'PT', status: 'ACTIVE' },
  });
  if (!ptCard) throw new AppError('没有可用的私教卡，请先购买');
  if ((ptCard.remainTimes || 0) <= 0) throw new AppError('私教课已用完，请先续费');

  const [session, updatedSchedule, updatedCard] = await prisma.$transaction([
    prisma.pTSession.create({
      data: {
        scheduleId, memberId, coachId: schedule.coachId,
        memberCardId: ptCard.id, note,
      },
    }),
    prisma.pTSchedule.update({ where: { id: scheduleId }, data: { status: 'BOOKED' } }),
    prisma.memberCard.update({
      where: { id: ptCard.id },
      data: { remainTimes: { decrement: 1 } },
    }),
  ]);

  if ((updatedCard.remainTimes || 0) <= 0) {
    await prisma.memberCard.update({ where: { id: ptCard.id }, data: { status: 'USED_UP' } });
  }

  ok(res, { session, schedule: updatedSchedule, card: updatedCard }, '私教课预约成功');
}));

ptRouter.get('/sessions', asyncHandler(async (req, res) => {
  const { memberId, coachId, status } = req.query;
  const where: any = {};
  if (memberId) where.memberId = memberId as string;
  if (coachId) where.coachId = coachId as string;
  if (status) where.status = status as any;
  const sessions = await prisma.pTSession.findMany({
    where,
    include: { member: true, coach: true, schedule: true },
    orderBy: { createdAt: 'desc' },
  });
  ok(res, sessions);
}));

ptRouter.post('/sessions/:id/complete', asyncHandler(async (req, res) => {
  const session = await prisma.pTSession.update({
    where: { id: req.params.id },
    data: { status: 'COMPLETED', completedAt: new Date() },
  });
  ok(res, session, '课程已完成');
}));

ptRouter.post('/sessions/:id/cancel', asyncHandler(async (req, res) => {
  const session = await prisma.pTSession.findUnique({ where: { id: req.params.id } });
  if (!session) throw new AppError('预约不存在', 404);
  if (session.status !== 'CONFIRMED') throw new AppError('该预约不可取消');

  const [updatedSession, updatedSchedule] = await prisma.$transaction([
    prisma.pTSession.update({ where: { id: req.params.id }, data: { status: 'CANCELLED' } }),
    prisma.pTSchedule.update({ where: { id: session.scheduleId }, data: { status: 'AVAILABLE' } }),
  ]);

  if (session.memberCardId) {
    await prisma.memberCard.update({
      where: { id: session.memberCardId },
      data: { remainTimes: { increment: 1 } },
    });
  }
  ok(res, { session: updatedSession, schedule: updatedSchedule }, '已取消，课时已退还');
}));
