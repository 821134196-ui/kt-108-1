import { Router } from 'express';
import { prisma, asyncHandler, ok, AppError } from '@gym/common';

export const memberRouter = Router();

memberRouter.get('/', asyncHandler(async (req, res) => {
  const { storeId, keyword } = req.query;
  const where: any = {};
  if (storeId) where.storeId = storeId as string;
  if (keyword) {
    where.OR = [
      { name: { contains: keyword as string } },
      { phone: { contains: keyword as string } },
    ];
  }
  const members = await prisma.member.findMany({
    where,
    include: { cards: true, store: true },
    orderBy: { createdAt: 'desc' },
  });
  ok(res, members);
}));

memberRouter.get('/:id', asyncHandler(async (req, res) => {
  const member = await prisma.member.findUnique({
    where: { id: req.params.id },
    include: { cards: true, store: true, coupons: { include: { coupon: true } } },
  });
  if (!member) throw new AppError('会员不存在', 404);
  ok(res, member);
}));

memberRouter.post('/', asyncHandler(async (req, res) => {
  const { storeId, name, phone, gender, birthDate, referrerId } = req.body;
  const referralCode = 'GYM' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const member = await prisma.member.create({
    data: { storeId, name, phone, gender, birthDate: birthDate ? new Date(birthDate) : null, referralCode, referrerId },
  });
  ok(res, member, '会员创建成功');
}));

memberRouter.put('/:id', asyncHandler(async (req, res) => {
  const { name, phone, gender, birthDate } = req.body;
  const member = await prisma.member.update({
    where: { id: req.params.id },
    data: { name, phone, gender, birthDate: birthDate ? new Date(birthDate) : null },
  });
  ok(res, member, '会员更新成功');
}));

memberRouter.post('/cards', asyncHandler(async (req, res) => {
  const { memberId, cardType, name, totalTimes, startDate, endDate, price } = req.body;
  const card = await prisma.memberCard.create({
    data: {
      memberId,
      cardType: cardType as string,
      name,
      totalTimes: totalTimes || null,
      remainTimes: totalTimes || null,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      price,
    },
  });
  ok(res, card, '会员卡创建成功');
}));

memberRouter.get('/:id/cards', asyncHandler(async (req, res) => {
  const cards = await prisma.memberCard.findMany({
    where: { memberId: req.params.id },
    include: { renewals: true, freezes: true },
    orderBy: { createdAt: 'desc' },
  });
  ok(res, cards);
}));

memberRouter.post('/cards/:cardId/renew', asyncHandler(async (req, res) => {
  const { cardId } = req.params;
  const { price, addDays, addTimes } = req.body;
  const card = await prisma.memberCard.findUnique({ where: { id: cardId } });
  if (!card) throw new AppError('会员卡不存在', 404);

  const updateData: any = {};
  if (addDays && card.endDate) {
    const newEnd = new Date(card.endDate);
    newEnd.setDate(newEnd.getDate() + addDays);
    updateData.endDate = newEnd;
    if (card.status === 'EXPIRED') updateData.status = 'ACTIVE';
  }
  if (addTimes && card.cardType === 'TIMES') {
    updateData.remainTimes = (card.remainTimes || 0) + addTimes;
    updateData.totalTimes = (card.totalTimes || 0) + addTimes;
    if (card.status === 'USED_UP') updateData.status = 'ACTIVE';
  }

  const [renewal, updatedCard] = await prisma.$transaction([
    prisma.cardRenewal.create({ data: { memberCardId: cardId, price, addDays: addDays || null, addTimes: addTimes || null } }),
    prisma.memberCard.update({ where: { id: cardId }, data: updateData }),
  ]);
  ok(res, { renewal, card: updatedCard }, '续费成功');
}));

memberRouter.post('/cards/:cardId/freeze', asyncHandler(async (req, res) => {
  const { cardId } = req.params;
  const { startDate, endDate, reason } = req.body;
  const card = await prisma.memberCard.findUnique({ where: { id: cardId } });
  if (!card) throw new AppError('会员卡不存在', 404);
  if (card.status !== 'ACTIVE') throw new AppError('只有活跃卡才能冻结');

  const [freeze, updatedCard] = await prisma.$transaction([
    prisma.cardFreeze.create({ data: { memberCardId: cardId, startDate: new Date(startDate), endDate: new Date(endDate), reason } }),
    prisma.memberCard.update({ where: { id: cardId }, data: { status: 'FROZEN', freezeStart: new Date(startDate), freezeEnd: new Date(endDate) } }),
  ]);
  ok(res, { freeze, card: updatedCard }, '冻结成功');
}));

memberRouter.post('/cards/:cardId/unfreeze', asyncHandler(async (req, res) => {
  const { cardId } = req.params;
  const card = await prisma.memberCard.update({
    where: { id: cardId },
    data: { status: 'ACTIVE', freezeStart: null, freezeEnd: null },
  });
  ok(res, card, '解冻成功');
}));

memberRouter.post('/checkin', asyncHandler(async (req, res) => {
  const { memberId, storeId, memberCardId } = req.body;
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) throw new AppError('会员不存在', 404);

  let usedCard: any = null;
  if (memberCardId) {
    const card = await prisma.memberCard.findUnique({ where: { id: memberCardId } });
    if (!card) throw new AppError('会员卡不存在', 404);
    if (card.status !== 'ACTIVE') throw new AppError('会员卡状态异常，无法入场');
    if (card.cardType === 'TIMES' && card.remainTimes !== null && card.remainTimes <= 0) {
      throw new AppError('次卡已用完');
    }
    if (card.cardType === 'PERIOD' && card.endDate && new Date(card.endDate) < new Date()) {
      throw new AppError('期卡已过期');
    }
    if (card.cardType === 'TIMES') {
      usedCard = await prisma.memberCard.update({
        where: { id: memberCardId },
        data: { remainTimes: { decrement: 1 } },
      });
      if ((usedCard.remainTimes || 0) <= 0) {
        await prisma.memberCard.update({ where: { id: memberCardId }, data: { status: 'USED_UP' } });
      }
    }
  }

  const checkIn = await prisma.checkIn.create({ data: { memberId, storeId, memberCardId: memberCardId || null } });
  ok(res, { checkIn, card: usedCard }, '入场核销成功');
}));

memberRouter.get('/:id/checkins', asyncHandler(async (req, res) => {
  const checkins = await prisma.checkIn.findMany({
    where: { memberId: req.params.id },
    include: { store: true },
    orderBy: { checkInAt: 'desc' },
  });
  ok(res, checkins);
}));
