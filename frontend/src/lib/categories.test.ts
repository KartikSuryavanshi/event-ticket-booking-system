import { getCategoryMeta } from './categories';

describe('getCategoryMeta', () => {
  it('returns the right label for known categories', () => {
    expect(getCategoryMeta('concert').label).toBe('Concert');
    expect(getCategoryMeta('conference').label).toBe('Conference');
    expect(getCategoryMeta('sports').label).toBe('Sports');
    expect(getCategoryMeta('theatre').label).toBe('Theatre');
  });

  it('is case-insensitive', () => {
    expect(getCategoryMeta('Concert').label).toBe('Concert');
  });

  it('falls back gracefully for unknown categories', () => {
    const meta = getCategoryMeta('workshop');
    expect(meta.label).toBe('workshop');
    expect(meta.Icon).toBeDefined();
  });
});
