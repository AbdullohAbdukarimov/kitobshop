export function deliveryFee(total: number): number {
  return total >= 100000 ? 0 : 15000;
}