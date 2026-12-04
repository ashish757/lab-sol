import { FormulaDefinition } from '../types';
import { toFiniteNumber } from '../utils';

export const sugarProductionFormulas: Record<string, FormulaDefinition> = {
  // --- Raw Data Pass-Throughs (Additive) ---
  l31: {
    label: 'L-31 Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.l31),
  },
  m31: {
    label: 'M-31 Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.m31),
  },
  s31: {
    label: 'S-31 Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.s31),
  },
  l30: {
    label: 'L-30 Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.l30),
  },
  m30: {
    label: 'M-30 Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.m30),
  },
  s30: {
    label: 'S-30 Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.s30),
  },
  sSs31Export: {
    label: 'S/SS-31 Export Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.sSs31Export),
  },
  rawSugar: {
    label: 'Raw Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.rawSugar),
  },
  llBold: {
    label: 'LL Bold Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.llBold),
  },
  brownSugar: {
    label: 'Brown Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.brownSugar),
  },
  scrapingSugar: {
    label: 'Scraping Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.scrapingSugar),
  },

  // --- Calculated Total ---
  totalSugarBagged: {
    label: 'Total Sugar Bagged',
    type: 'ADDITIVE',
    calculate: (data) => {
      return (
        toFiniteNumber(data.l31) +
        toFiniteNumber(data.m31) +
        toFiniteNumber(data.s31) +
        toFiniteNumber(data.l30) +
        toFiniteNumber(data.m30) +
        toFiniteNumber(data.s30) +
        toFiniteNumber(data.sSs31Export) +
        toFiniteNumber(data.rawSugar) +
        toFiniteNumber(data.llBold) +
        toFiniteNumber(data.brownSugar) +
        toFiniteNumber(data.scrapingSugar)
      );
    },
  },

  // --- Sugar Reprocess Pass-Throughs ---
  remaltingWhiteSugar: {
    label: 'Remalting White Sugar',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.remaltingWhiteSugar),
  },
  reprocessBrownSugar: {
    label: 'Reprocess Brown Sugar',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.reprocessBrownSugar),
  },
  reprocessRawSugar: {
    label: 'Reprocess Raw Sugar',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.reprocessRawSugar),
  },
  reprocessScrapSugar: {
    label: 'Reprocess Scraping Sugar',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.reprocessScrapSugar),
  },
};
