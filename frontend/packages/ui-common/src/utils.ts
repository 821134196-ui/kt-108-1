export const formatDate = (date: Date | string | null | undefined, fmt: string = 'YYYY-MM-DD') => {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  const map: Record<string, string> = {
    YYYY: String(d.getFullYear()),
    MM: String(d.getMonth() + 1).padStart(2, '0'),
    DD: String(d.getDate()).padStart(2, '0'),
    HH: String(d.getHours()).padStart(2, '0'),
    mm: String(d.getMinutes()).padStart(2, '0'),
    ss: String(d.getSeconds()).padStart(2, '0'),
  };
  return fmt.replace(/YYYY|MM|DD|HH|mm|ss/g, (m) => map[m]);
};

export const formatDateTime = (date: Date | string) => formatDate(date, 'YYYY-MM-DD HH:mm');

export const CardTypeMap: Record<string, string> = {
  TIMES: '次卡',
  PERIOD: '期卡',
  PT: '私教卡',
};

export const CardStatusMap: Record<string, string> = {
  ACTIVE: '活跃',
  FROZEN: '已冻结',
  EXPIRED: '已过期',
  USED_UP: '已用完',
};

export const BookingStatusMap: Record<string, string> = {
  CONFIRMED: '已确认',
  WAITLIST: '候补中',
  CANCELLED: '已取消',
  COMPLETED: '已完成',
  NO_SHOW: '未到店',
};

export const CourseStatusMap: Record<string, string> = {
  SCHEDULED: '已排期',
  ONGOING: '进行中',
  ENDED: '已结束',
  CANCELLED: '已取消',
};

export const CouponStatusMap: Record<string, string> = {
  ACTIVE: '可用',
  USED: '已使用',
  EXPIRED: '已过期',
};

export const CouponTypeMap: Record<string, string> = {
  DISCOUNT: '折扣券',
  CASH: '现金券',
  FREE_COURSE: '免费课',
};
