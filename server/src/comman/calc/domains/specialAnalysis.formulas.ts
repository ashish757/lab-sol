import { FormulaDefinition } from '../types';
import { safeDivide, toFiniteNumber } from '../utils';

export const specialAnalysisFormulas: Record<string, FormulaDefinition> = {
  // --- Weighted Products (Hidden, ADDITIVE) ---
  _divertedSyrupTrs_Product: {
    label: 'Diverted Syrup TRS Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.divertedSyrupTrs) * toFiniteNumber(data.caneCrushed),
  },
  _BheavyMolassesTrs_Product: {
    label: 'B-Heavy Molasses TRS Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.BheavyMolassesTrs) * toFiniteNumber(data.caneCrushed),
  },
  _FinalMolassesTrs_Product: {
    label: 'Final Molasses TRS Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.FinalMolassesTrs) * toFiniteNumber(data.caneCrushed),
  },
  _MJSucrosePurity_Product: {
    label: 'Mixed Juice Sucrose Purity Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.MJSucrosePurity) *
      toFiniteNumber(data.grossMixedJuice),
  },
  _rsPrimaryJuice_Product: {
    label: 'RS Primary Juice Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.rsPrimaryJuice) * toFiniteNumber(data.caneCrushed),
  },
  _primaryJuiceColour_Product: {
    label: 'Primary Juice Colour Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.primaryJuiceColour) *
      toFiniteNumber(data.caneCrushed),
  },

  // --- Weighted Averages (Visible, DERIVED) ---
  divertedSyrupTrs_Avg: {
    label: 'Diverted Syrup TRS (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._divertedSyrupTrs_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  BheavyMolassesTrs_Avg: {
    label: 'B-Heavy Molasses TRS (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._BheavyMolassesTrs_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  FinalMolassesTrs_Avg: {
    label: 'Final Molasses TRS (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._FinalMolassesTrs_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  MJSucrosePurity_Avg: {
    label: 'Mixed Juice Sucrose Purity (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._MJSucrosePurity_Product),
        toFiniteNumber(data.grossMixedJuice),
        2,
      ),
  },
  rsPrimaryJuice_Avg: {
    label: 'RS Primary Juice (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._rsPrimaryJuice_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  primaryJuiceColour_Avg: {
    label: 'Primary Juice Colour (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._primaryJuiceColour_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
};
