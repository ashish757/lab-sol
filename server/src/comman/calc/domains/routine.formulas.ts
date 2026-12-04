import { FormulaDefinition } from '../types';
import { safeDivide, toFiniteNumber } from '../utils';

export const routineAnalysisFormulas: Record<string, FormulaDefinition> = {
  // --- Weighted Products (Hidden, ADDITIVE) ---
  _primaryJuiceBrix_Product: {
    label: 'Primary Juice Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.primaryJuiceBrix) * toFiniteNumber(data.caneCrushed),
  },
  _primaryJuicePol_Product: {
    label: 'Primary Juice Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.primaryJuicePol) * toFiniteNumber(data.caneCrushed),
  },
  _mixedJuiceBrix_Product: {
    label: 'Mixed Juice Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.mixedJuiceBrix) * toFiniteNumber(data.caneCrushed),
  },
  _mixedJuicePol_Product: {
    label: 'Mixed Juice Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.mixedJuicePol) * toFiniteNumber(data.caneCrushed),
  },
  _lastMillJuiceBrix_Product: {
    label: 'Last Mill Juice Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.lastMillJuiceBrix) * toFiniteNumber(data.caneCrushed),
  },
  _lastMillJuicePol_Product: {
    label: 'Last Mill Juice Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.lastMillJuicePol) * toFiniteNumber(data.caneCrushed),
  },
  _clearJuiceBrix_Product: {
    label: 'Clear Juice Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.clearJuiceBrix) * toFiniteNumber(data.caneCrushed),
  },
  _clearJuicePol_Product: {
    label: 'Clear Juice Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.clearJuicePol) * toFiniteNumber(data.caneCrushed),
  },
  _divertedSyrupBrix_Product: {
    label: 'Diverted Syrup Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.divertedSyrupBrix) * toFiniteNumber(data.caneCrushed),
  },
  _divertedSyrupPol_Product: {
    label: 'Diverted Syrup Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.divertedSyrupPol) * toFiniteNumber(data.caneCrushed),
  },
  _unsulphuredSyrupBrix_Product: {
    label: 'Unsulphured Syrup Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.unsulphuredSyrupBrix) *
      toFiniteNumber(data.caneCrushed),
  },
  _unsulphuredSyrupPol_Product: {
    label: 'Unsulphured Syrup Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.unsulphuredSyrupPol) *
      toFiniteNumber(data.caneCrushed),
  },
  _sulphuredSyrupBrix_Product: {
    label: 'Sulphured Syrup Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.sulphuredSyrupBrix) *
      toFiniteNumber(data.caneCrushed),
  },
  _sulphuredSyrupPol_Product: {
    label: 'Sulphured Syrup Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.sulphuredSyrupPol) * toFiniteNumber(data.caneCrushed),
  },
  _filterJuiceBrix_Product: {
    label: 'Filter Juice Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.filterJuiceBrix) * toFiniteNumber(data.caneCrushed),
  },
  _filterJuicePol_Product: {
    label: 'Filter Juice Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.filterJuicePol) * toFiniteNumber(data.caneCrushed),
  },
  _finalMolassesBrix_Product: {
    label: 'Final Molasses Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.finalMolassesBrix) * toFiniteNumber(data.caneCrushed),
  },
  _finalMolassesPol_Product: {
    label: 'Final Molasses Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.finalMolassesPol) * toFiniteNumber(data.caneCrushed),
  },
  _polPercentSugar_Product: {
    label: 'Pol Percent Sugar Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.polPercentSugar) * toFiniteNumber(data.caneCrushed),
  },
  _bagasseMoisture_Product: {
    label: 'Bagasse Moisture Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.bagasseMoisture) * toFiniteNumber(data.BagasseCalc),
  },
  _bagassePol_Product: {
    label: 'Bagasse Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.bagassePol) * toFiniteNumber(data.BagasseCalc),
  },
  _filterCakeMoisture_Product: {
    label: 'Filter Cake Moisture Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.filterCakeMoisture) *
      toFiniteNumber(data.filterCakeProduction),
  },
  _filterCakePol_Product: {
    label: 'Filter Cake Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.filterCakePol) *
      toFiniteNumber(data.filterCakeProduction),
  },
  _aMassecuiteBrix_Product: {
    label: 'A Massecuite Brix Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.aMassecuiteBrix) * toFiniteNumber(data.aMassecuite),
  },
  _aMassecuitePol_Product: {
    label: 'A Massecuite Pol Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.aMassecuitePol) * toFiniteNumber(data.aMassecuite),
  },

  // --- Weighted Averages (Visible, DERIVED) ---
  primaryJuiceBrix_Avg: {
    label: 'Primary Juice Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._primaryJuiceBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  primaryJuicePol_Avg: {
    label: 'Primary Juice Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._primaryJuicePol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  mixedJuiceBrix_Avg: {
    label: 'Mixed Juice Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._mixedJuiceBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  mixedJuicePol_Avg: {
    label: 'Mixed Juice Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._mixedJuicePol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  lastMillJuiceBrix_Avg: {
    label: 'Last Mill Juice Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._lastMillJuiceBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  lastMillJuicePol_Avg: {
    label: 'Last Mill Juice Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._lastMillJuicePol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  clearJuiceBrix_Avg: {
    label: 'Clear Juice Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._clearJuiceBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  clearJuicePol_Avg: {
    label: 'Clear Juice Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._clearJuicePol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  divertedSyrupBrix_Avg: {
    label: 'Diverted Syrup Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._divertedSyrupBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  divertedSyrupPol_Avg: {
    label: 'Diverted Syrup Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._divertedSyrupPol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  unsulphuredSyrupBrix_Avg: {
    label: 'Unsulphured Syrup Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._unsulphuredSyrupBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  unsulphuredSyrupPol_Avg: {
    label: 'Unsulphured Syrup Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._unsulphuredSyrupPol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  sulphuredSyrupBrix_Avg: {
    label: 'Sulphured Syrup Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._sulphuredSyrupBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  sulphuredSyrupPol_Avg: {
    label: 'Sulphured Syrup Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._sulphuredSyrupPol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  filterJuiceBrix_Avg: {
    label: 'Filter Juice Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._filterJuiceBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  filterJuicePol_Avg: {
    label: 'Filter Juice Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._filterJuicePol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  finalMolassesBrix_Avg: {
    label: 'Final Molasses Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._finalMolassesBrix_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  finalMolassesPol_Avg: {
    label: 'Final Molasses Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._finalMolassesPol_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  polPercentSugar_Avg: {
    label: 'Pol Percent Sugar (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._polPercentSugar_Product),
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  bagasseMoisture_Avg: {
    label: 'Bagasse Moisture (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._bagasseMoisture_Product),
        toFiniteNumber(data.BagasseCalc),
        2,
      ),
  },
  bagassePol_Avg: {
    label: 'Bagasse Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._bagassePol_Product),
        toFiniteNumber(data.BagasseCalc),
        2,
      ),
  },
  filterCakeMoisture_Avg: {
    label: 'Filter Cake Moisture (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._filterCakeMoisture_Product),
        toFiniteNumber(data.filterCakeProduction),
        2,
      ),
  },
  filterCakePol_Avg: {
    label: 'Filter Cake Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._filterCakePol_Product),
        toFiniteNumber(data.filterCakeProduction),
        2,
      ),
  },
  aMassecuiteBrix_Avg: {
    label: 'A Massecuite Brix (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._aMassecuiteBrix_Product),
        toFiniteNumber(data.aMassecuite),
        2,
      ),
  },
  aMassecuitePol_Avg: {
    label: 'A Massecuite Pol (Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._aMassecuitePol_Product),
        toFiniteNumber(data.aMassecuite),
        2,
      ),
  },
};
