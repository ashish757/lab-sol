import { analysisConfig, getAllFields } from '../../../shared/analysisFields';

export interface ReportFieldOption {
  id: string;
  label: string;
  group: string;
  defaultSelected?: boolean;
}

const BACKEND_METRICS: Array<{ id: string; label: string; includeOnDate?: boolean }> = [
  { id: 'caneCrushed', label: 'Cane Crushed', includeOnDate: false },
  { id: 'totalSugarBagged', label: 'Total Sugar Bagged', includeOnDate: false },
  { id: 'EstimatedRecovery', label: 'Estimated Recovery (% Cane)', includeOnDate: true },
  { id: 'BaggingRecovery', label: 'Bagging Recovery (% Cane)', includeOnDate: true },
  { id: 'primaryJuicePty', label: 'Primary Juice Purity (%)', includeOnDate: true },
  { id: 'MixedJuicePty', label: 'Mixed Juice Purity (%)', includeOnDate: true },
  { id: 'TotalLosses', label: 'Total Pol Losses (% Cane)', includeOnDate: true },
  { id: 'CrushRateInclStoppages', label: 'Crush Rate per 24 Hrs (Incl. Stoppages)', includeOnDate: true },
  { id: 'CrushRateExclStoppages', label: 'Crush Rate per 24 Hrs (Excl. Stoppages)', includeOnDate: true },
];

const backendCalculatedOptions: ReportFieldOption[] = BACKEND_METRICS.flatMap((metric) => {
  const entries: ReportFieldOption[] = [];
  if (metric.includeOnDate) {
    entries.push({
      id: metric.id,
      label: `${metric.label} (On Date)`,
      group: 'Backend Calculated',
    });
  }
  entries.push(
    {
      id: `${metric.id}__toMonth`,
      label: `${metric.label} (To Month)`,
      group: 'Backend Calculated',
    },
    {
      id: `${metric.id}__toDate`,
      label: `${metric.label} (To Date)`,
      group: 'Backend Calculated',
    },
  );
  return entries;
});

export const customReportFields: ReportFieldOption[] = [
  // General Session/System Fields
  { id: 'plantName', label: 'Plant Name', group: 'General', defaultSelected: true },
  { id: 'plantCode', label: 'Plant Code', group: 'General', defaultSelected: true },
  { id: 'date', label: 'Date', group: 'General', defaultSelected: true },

  ...backendCalculatedOptions,

  // All manual entry and frontend calculated fields
  ...getAllFields(analysisConfig).map((f) => ({
    id: f.id,
    label: f.subLabel ? `${f.label} (${f.subLabel})` : f.label,
    group: 'Analysis Data',
  })),
];
