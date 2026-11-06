import { describe, it, expect } from 'vitest';
import { formatCurrency } from '@/utils/currencyHelper';

describe('formatCurrency', () => {
  it('formats amounts with grouping and two decimals', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
  });

  it('formats negative amounts', () => {
    expect(formatCurrency(-12.34)).toBe('-$12.34');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('$0.00');
  });

  it('formats numeric strings', () => {
    expect(formatCurrency('1234.5')).toBe('$1,234.50');
  });

  it('returns a placeholder for missing or invalid values', () => {
    expect(formatCurrency(undefined)).toBe('—');
    expect(formatCurrency(null)).toBe('—');
    expect(formatCurrency('not a number')).toBe('—');
  });
});
