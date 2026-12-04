import { describe, it, expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { useDailyLogCalculations, CALCULATIONS_CONFIG } from './useDailyLogCalculations';

function Harness({
  defaultValues,
  onReady,
}: {
  defaultValues: Record<string, any>;
  onReady: (getValues: () => Record<string, any>) => void;
}) {
  const { control, setValue, getValues } = useForm({ defaultValues });
  useDailyLogCalculations(control, setValue);
  onReady(getValues);
  return null;
}

describe('useDailyLogCalculations', () => {
  it('computes grossMixedJuice using mixedJuiceSpecificGravity (not imbibitionWater)', async () => {
    let readValues: () => Record<string, any> = () => ({});

    render(
      <Harness
        defaultValues={{
          imbibitionWaterRawData: 2500,
          imbibitionWaterSpecificGavity: 1.0,
          grossMixedJuiceRawData: 10000,
          mixedJuiceSpecificGravity: 1.05,
        }}
        onReady={(fn) => {
          readValues = fn;
        }}
      />,
    );

    await waitFor(() => {
      const values = readValues();
      expect(values.imbibitionWater).toBe(2500);
      expect(values.grossMixedJuice).toBe(10500);
    });
  });

  it('computes closingBal, totalSugarBagged, totalMassecuite, totalHoursLost, cropDay, and dayAvaliableHours', async () => {
    let readValues: () => Record<string, any> = () => ({});

    render(
      <Harness
        defaultValues={{
          seasonStartDate: '2026-11-01',
          todayDate: '2026-11-05',
          dayUnavaliableHours: 2,
          caneOpeningBalance: 500,
          caneReceived: 10000,
          caneCrushed: 9500,
          l31: 700,
          scrapingSugar: 50,
          aMassecuite: 1200,
          bMassecuite: 800,
          stopNoCane: '01:30',
          stopProcessMech: '00:45',
        }}
        onReady={(fn) => {
          readValues = fn;
        }}
      />,
    );

    await waitFor(() => {
      const values = readValues();
      expect(values.cropDay).toBe(5);
      expect(values.dayAvaliableHours).toBe(22);
      expect(values.closingBal).toBe(1000);
      expect(values.totalSugarBagged).toBe(750);
      expect(values.totalMassecuite).toBe(2000);
      expect(values.totalHoursLost).toBe('2:15');
    });
  });

  it('has unique targetFields in CALCULATIONS_CONFIG', () => {
    const targets = CALCULATIONS_CONFIG.map((c) => c.targetField);
    expect(new Set(targets).size).toBe(targets.length);
  });
});
