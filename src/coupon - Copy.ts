export function applyCoupon(total: number, percent: number): number {
  if (!Number.isFinite(total)) {
    throw new Error('total son bo\'lishi kerak');
  }
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error('percent 0 va 100 orasida bo\'lishi kerak');
  }
  return total - (total * percent) / 100;
}