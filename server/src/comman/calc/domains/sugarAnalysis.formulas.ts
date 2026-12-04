import { FormulaDefinition } from '../types';
import { safeDivide, toFiniteNumber } from '../utils';

export const sugarAnalysisLGradeFormulas: Record<string, FormulaDefinition> = {
  // 1. Weighted Products (Quantity x Quality) - ADDITIVE, hidden from reports
  _LsugarColourGs10_Product: {
    label: 'L-31 Sugar Colour GS-10 Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.l31sugarColourGs10) * toFiniteNumber(data.l31),
  },
  _LsugarColourGs8_Product: {
    label: 'L-31 Sugar Colour GS-8 Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.l31sugarColourGs8) * toFiniteNumber(data.l31),
  },
  _LsugarReflectance_Product: {
    label: 'L-31 Sugar Reflectance Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.l31sugarReflectance) * toFiniteNumber(data.l31),
  },
  _Lmoisture_Product: {
    label: 'L-31 Sugar Moisture Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.l31moisture) * toFiniteNumber(data.l31),
  },
  _llBoldColour_Product: {
    label: 'LL Bold Sugar Colour Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.llBoldColour) * toFiniteNumber(data.llBold),
  },
  _L30sugarColourGs10_Product: {
    label: 'L-30 Sugar Colour GS-10 Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.l30sugarColourGs10) * toFiniteNumber(data.l30),
  },

  // 2. Weighted Averages - DERIVED
  LsugarColourGs10_Avg: {
    label: 'L-31 Sugar Colour GS-10 (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._LsugarColourGs10_Product),
        toFiniteNumber(data.l31),
        2,
      ),
  },
  LsugarColourGs8_Avg: {
    label: 'L-31 Sugar Colour GS-8 (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._LsugarColourGs8_Product),
        toFiniteNumber(data.l31),
        2,
      ),
  },
  LsugarReflectance_Avg: {
    label: 'L-31 Sugar Reflectance (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._LsugarReflectance_Product),
        toFiniteNumber(data.l31),
        2,
      ),
  },
  Lmoisture_Avg: {
    label: 'L-31 Sugar Moisture (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._Lmoisture_Product),
        toFiniteNumber(data.l31),
        4,
      ),
  },
  llBoldColour_Avg: {
    label: 'LL Bold Sugar Colour (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._llBoldColour_Product),
        toFiniteNumber(data.llBold),
        2,
      ),
  },
  L30sugarColourGs10_Avg: {
    label: 'L-30 Sugar Colour GS-10 (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._L30sugarColourGs10_Product),
        toFiniteNumber(data.l30),
        2,
      ),
  },
};
