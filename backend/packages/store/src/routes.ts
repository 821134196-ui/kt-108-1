import { Router } from 'express';
import { prisma, asyncHandler, ok, AppError } from '@gym/common';

export const storeRouter = Router();

storeRouter.get('/', asyncHandler(async (req, res) => {
  const stores = await prisma.store.findMany({ orderBy: { createdAt: 'desc' } });
  ok(res, stores);
}));

storeRouter.get('/:id', asyncHandler(async (req, res) => {
  const store = await prisma.store.findUnique({ where: { id: req.params.id } });
  if (!store) throw new AppError('门店不存在', 404);
  ok(res, store);
}));

storeRouter.post('/', asyncHandler(async (req, res) => {
  const { name, address, phone, openTime, closeTime } = req.body;
  const store = await prisma.store.create({ data: { name, address, phone, openTime, closeTime } });
  ok(res, store, '门店创建成功');
}));

storeRouter.put('/:id', asyncHandler(async (req, res) => {
  const { name, address, phone, openTime, closeTime } = req.body;
  const store = await prisma.store.update({ where: { id: req.params.id }, data: { name, address, phone, openTime, closeTime } });
  ok(res, store, '门店更新成功');
}));

storeRouter.get('/:id/equipment', asyncHandler(async (req, res) => {
  const equipment = await prisma.equipment.findMany({
    where: { storeId: req.params.id },
    include: { bookings: true },
  });
  ok(res, equipment);
}));

storeRouter.post('/equipment', asyncHandler(async (req, res) => {
  const { storeId, name, zone, totalSlots } = req.body;
  const equipment = await prisma.equipment.create({ data: { storeId, name, zone, totalSlots } });
  ok(res, equipment, '器械区创建成功');
}));

storeRouter.post('/equipment/book', asyncHandler(async (req, res) => {
  const { equipmentId, memberId, startTime, endTime } = req.body;
  const equipment = await prisma.equipment.findUnique({
    where: { id: equipmentId },
    include: { bookings: true },
  });
  if (!equipment) throw new AppError('器械区不存在', 404);

  const start = new Date(startTime);
  const end = new Date(endTime);
  const overlapBookings = equipment.bookings.filter(b => {
    const bs = new Date(b.startTime), be = new Date(b.endTime);
    return !(end <= bs || start >= be);
  });

  if (overlapBookings.length >= equipment.totalSlots) {
    throw new AppError('该时段器械区已满');
  }

  const booking = await prisma.equipmentBooking.create({
    data: { equipmentId, memberId, startTime: start, endTime: end },
  });
  ok(res, booking, '器械区预约成功');
}));

storeRouter.get('/equipment/:id/bookings', asyncHandler(async (req, res) => {
  const { date } = req.query;
  const where: any = { equipmentId: req.params.id };
  if (date) {
    const d = new Date(date as string);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    where.startTime = { gte: d, lt: next };
  }
  const bookings = await prisma.equipmentBooking.findMany({
    where,
    include: { member: true },
    orderBy: { startTime: 'asc' },
  });
  ok(res, bookings);
}));

storeRouter.post('/bodytest', asyncHandler(async (req, res) => {
  const { memberId, storeId, height, weight, bmi, bodyFat, muscleMass, note } = req.body;
  const test = await prisma.bodyTest.create({
    data: {
      memberId, storeId,
      height: parseFloat(height),
      weight: parseFloat(weight),
      bmi: bmi ? parseFloat(bmi) : null,
      bodyFat: bodyFat ? parseFloat(bodyFat) : null,
      muscleMass: muscleMass ? parseFloat(muscleMass) : null,
      note,
    },
  });
  ok(res, test, '体测记录创建成功');
}));

storeRouter.get('/member/:memberId/bodytests', asyncHandler(async (req, res) => {
  const tests = await prisma.bodyTest.findMany({
    where: { memberId: req.params.memberId },
    include: { store: true },
    orderBy: { testedAt: 'desc' },
  });
  ok(res, tests);
}));
