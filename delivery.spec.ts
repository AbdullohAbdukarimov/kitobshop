import { deliveryFee } from './delivery.js';

describe('deliveryFee', () => {
  it('150 000 — yetkazish bepul', () => {
    expect(deliveryFee(150000)).toBe(0);
  });

  it('aynan 100 000 — yetkazish bepul', () => {
    expect(deliveryFee(100000)).toBe(0);
  });

  it('99 000 — yetkazish 15 000', () => {
    expect(deliveryFee(99000)).toBe(15000);
  });
});