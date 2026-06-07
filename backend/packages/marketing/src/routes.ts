import { Router } from 'express';
import { prisma, asyncHandler, ok, AppError } from '@gym/common';

export const marketingRouter = Router();

marketingRouter.get('/coupons', asyncHandler(async (req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  ok(res, coupons);
}));

marketingRouter.post('/coupons', asyncHandler(async (req, res) => {
  const { name, type, value, minConsume, startDate, endDate, totalCount, isTrial, description } = req.body;
  const coupon = await prisma.coupon.create({
    data: {
      name, type, value: parseFloat(value),
      minConsume: minConsume ? parseFloat(minConsume) : null,
      startDate: new Date(startDate), endDate: new Date(endDate),
      totalCount, isTrial: !!isTrial, description,
    },
  });
  ok(res, coupon, '优惠券创建成功');
}));

marketingRouter.post('/coupons/:id/issue', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { memberId, source } = req.body;
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) throw new AppError('优惠券不存在', 404);
  if (coupon.usedCount >= coupon.totalCount) throw new AppError('优惠券已领完');

  const [memberCoupon, updatedCoupon] = await prisma.$transaction([
    prisma.memberCoupon.create({
      data: { memberId, couponId: id, status: 'ACTIVE', source: source || '发放' },
    }),
    prisma.coupon.update({ where: { id }, data: { usedCount: { increment: 1 } } }),
  ]);
  ok(res, { memberCoupon, coupon: updatedCoupon }, '优惠券已发放');
}));

marketingRouter.get('/members/:memberId/coupons', asyncHandler(async (req, res) => {
  const coupons = await prisma.memberCoupon.findMany({
    where: { memberId: req.params.memberId },
    include: { coupon: true },
    orderBy: { createdAt: 'desc' },
  });
  ok(res, coupons);
}));

marketingRouter.post('/coupons/use/:memberCouponId', asyncHandler(async (req, res) => {
  const { memberCouponId } = req.params;
  const mc = await prisma.memberCoupon.findUnique({ where: { id: memberCouponId } });
  if (!mc) throw new AppError('优惠券不存在', 404);
  if (mc.status !== 'ACTIVE') throw new AppError('优惠券不可用');

  const updated = await prisma.memberCoupon.update({
    where: { id: memberCouponId },
    data: { status: 'USED', usedAt: new Date() },
  });
  ok(res, updated, '优惠券已使用');
}));

marketingRouter.get('/referrals', asyncHandler(async (req, res) => {
  const members = await prisma.member.findMany({
    include: {
      referrer: true,
      _count: { select: { referrals: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  ok(res, members);
}));

marketingRouter.post('/invite/use', asyncHandler(async (req, res) => {
  const { newMemberId, referralCode } = req.body;
  const referrer = await prisma.member.findUnique({ where: { referralCode } });
  if (!referrer) throw new AppError('邀请码无效', 404);

  const [updatedMember, coupons] = await prisma.$transaction([
    prisma.member.update({ where: { id: newMemberId }, data: { referrerId: referrer.id } }),
    prisma.coupon.findFirst({ where: { isTrial: false }, orderBy: { createdAt: 'desc' } }),
  ]);

  let rewardCoupon: any = null;
  if (coupons) {
    rewardCoupon = await prisma.memberCoupon.create({
      data: { memberId: referrer.id, couponId: coupons.id, status: 'ACTIVE', source: '邀请有礼' },
    });
  }
  ok(res, { member: updatedMember, rewardCoupon }, '邀请已生效');
}));

marketingRouter.get('/trial-courses', asyncHandler(async (req, res) => {
  const courses = await prisma.course.findMany({
    where: { isTrial: true },
    include: { coach: true, store: true, bookings: true },
    orderBy: { startTime: 'asc' },
  });
  ok(res, courses);
}));
