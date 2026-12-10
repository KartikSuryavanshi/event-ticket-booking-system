import { formatCurrency, formatDate, isEventPast, toDateTimeLocal } from './format';

describe('formatCurrency', () => {
  it('formats whole numbers with two decimals', () => {
    expect(formatCurrency(65)).toBe('$65.00');
  });

  it('formats decimals and rounding-friendly totals', () => {
    expect(formatCurrency(75.5)).toBe('$75.50');
    expect(formatCurrency(59.97)).toBe('$59.97');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('$0.00');
  });
});

describe('isEventPast', () => {
  it('returns true for a date in the past', () => {
    expect(isEventPast(new Date(Date.now() - 60_000))).toBe(true);
  });

  it('returns false for a future date', () => {
    expect(isEventPast(new Date(Date.now() + 60_000))).toBe(false);
  });
});

describe('formatDate', () => {
  it('includes the year in the formatted output', () => {
    expect(formatDate('2026-06-14T19:00:00.000Z')).toMatch(/2026/);
  });
});

describe('toDateTimeLocal', () => {
  it('produces a datetime-local compatible string', () => {
    expect(toDateTimeLocal('2026-06-14T19:00:00.000Z')).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
    );
  });
});
