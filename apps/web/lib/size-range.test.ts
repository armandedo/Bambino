import { describe, expect, it } from 'vitest';
import { ageSpan, sizeMonths, spanAudience, spanProse, spanTitle } from './size-range';

describe('size ranges', () => {
  it('reads month and year size codes, and ignores others', () => {
    expect(sizeMonths('0-3M')).toEqual({ from: 0, to: 3 });
    expect(sizeMonths('2-3Y')).toEqual({ from: 24, to: 36 });
    expect(sizeMonths('XL')).toBeUndefined();
  });

  it('spans from the youngest to the oldest size', () => {
    expect(ageSpan(['6-9M', '0-3M', '18-24M', 'XL'])).toEqual({ from: 0, to: 24 });
    expect(ageSpan([])).toBeUndefined();
  });

  it('writes months up to two years, years beyond', () => {
    expect(spanTitle({ from: 0, to: 24 })).toBe('0–24 Months');
    expect(spanProse({ from: 3, to: 24 })).toBe('3 to 24 months');
    expect(spanTitle({ from: 0, to: 60 })).toBe('0–5 Years');
    expect(spanProse({ from: 24, to: 48 })).toBe('2 to 4 years');
  });

  it('names the audience from what is stocked, widening with older sizes', () => {
    expect(spanAudience({ from: 0, to: 3 })).toBe('Newborn');
    expect(spanAudience({ from: 0, to: 24 })).toBe('Baby');
    expect(spanAudience({ from: 0, to: 48 })).toBe('Baby & Little Kids');
    expect(spanAudience({ from: 24, to: 48 })).toBe('Little Kids');
    expect(spanAudience({ from: 0, to: 96 })).toBe('Baby & Kids');
    expect(spanAudience({ from: 60, to: 216 })).toBe('Kids & Teen');
    expect(spanAudience({ from: 0, to: 216 })).toBe('Baby to Teen');
  });
});
