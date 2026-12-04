import { describe, it, expect } from 'vitest';
import { customReportFields } from './customReportFields';

describe('customReportFields', () => {
  it('keeps every field ID unique and ensures every field has a distinct human-readable label', () => {
    const ids = new Set<string>();

    for (const field of customReportFields) {
      expect(ids.has(field.id)).toBe(false);
      ids.add(field.id);
      expect(field.label.trim().length).toBeGreaterThan(0);
      expect(field.label).not.toBe(field.id);
    }
  });

  it('includes To Month and To Date options for Backend Calculated metrics', () => {
    const ids = new Set(customReportFields.map((f) => f.id));
    expect(ids.has('caneCrushed__toMonth')).toBe(true);
    expect(ids.has('caneCrushed__toDate')).toBe(true);
    expect(ids.has('EstimatedRecovery')).toBe(true);
    expect(ids.has('EstimatedRecovery__toMonth')).toBe(true);
    expect(ids.has('EstimatedRecovery__toDate')).toBe(true);
  });
});
