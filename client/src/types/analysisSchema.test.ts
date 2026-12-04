import { describe, it, expect } from 'vitest';
import { analysisSchema } from './analysisSchema';

describe('analysisSchema (dynamic Zod schema)', () => {
  it('requires todayDate and coerces valid numeric/duration fields', () => {
    const missingDate = analysisSchema.safeParse({});
    expect(missingDate.success).toBe(false);

    const valid = analysisSchema.safeParse({
      todayDate: '2026-12-01',
      caneCrushed: '10500',
      l31: '',
      stopNoCane: '02:30',
      stopMechanical: '',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.caneCrushed).toBe(10500);
      expect(valid.data.l31).toBeUndefined();
      expect(valid.data.stopNoCane).toBe('02:30');
    }
  });

  it('rejects invalid HH:MM stoppage durations', () => {
    const invalid = analysisSchema.safeParse({
      todayDate: '2026-12-01',
      stopNoCane: '02:75',
    });
    expect(invalid.success).toBe(false);
  });
});
