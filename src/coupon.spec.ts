import { describe, it, expect } from 'vitest';
import { applyCoupon } from './coupon.js';

describe('applyCoupon', () => {
  it('10% chegirma', () => {
    expect(applyCoupon(100000, 10)).toBe(90000);
  });

  it('chegaralar 0 va 100 ishlaydi', () => {
    expect(applyCoupon(100000, 0)).toBe(100000);
    expect(applyCoupon(100000, 100)).toBe(0);
  });

  it('101 va -1 xato beradi', () => {
    expect(() => applyCoupon(100000, 101)).toThrow();
    expect(() => applyCoupon(100000, -1)).toThrow();
  });

  it('matn va NaN xato beradi', () => {
    expect(() => applyCoupon('ikki' as unknown as number, 10)).toThrow();
    expect(() => applyCoupon(NaN, 10)).toThrow();
  });
});