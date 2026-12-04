import { FormulaDefinition } from '../types';
import { safeDivide, toFiniteNumber } from '../utils';

export const manufacturingFormulas: Record<string, FormulaDefinition> = {
  // --- Raw Data Pass-Throughs (Quantities, ADDITIVE) ---
  caneCrushed: {
    label: 'Cane Crushed',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.caneCrushed),
  },
  grossMixedJuice: {
    label: 'Gross Mixed Juice',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.grossMixedJuice),
  },
  filterCakeProduction: {
    label: 'Filter Cake Production',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.filterCakeProduction),
  },
  divertedSyrup: {
    label: 'Diverted Syrup',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.divertedSyrup),
  },
  molassesSentOut: {
    label: 'Final Molasses Sent Out',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.molassesSentOut),
  },
  PlantCrushingCapacity: {
    label: 'Plant Crushing Capacity (Qtls)',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) => toFiniteNumber(data.PlantCrushingCapacity),
  },
  grossMixedJuiceRawData: {
    label: 'Gross Mixed Juice Raw Data',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.grossMixedJuiceRawData),
  },

  imbibitionWaterCalc: {
    label: 'Imbibition Water Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const rawData = toFiniteNumber(data.imbibitionWaterRawData);
      const spGravity = toFiniteNumber(data.imbibitionWaterSpecificGavity);
      return rawData * spGravity;
    },
  },
  imbibitionPercentCane: {
    label: 'Imbibition (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.imbibitionWaterCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  grossMixedJuiceCalc: {
    label: 'Gross Mixed Juice Calculated',
    type: 'ADDITIVE',
    calculate: (data) => {
      const rawData = toFiniteNumber(data.grossMixedJuiceRawData);
      const spGravity = toFiniteNumber(data.mixedJuiceSpecificGravity);
      return rawData * spGravity;
    },
  },

  DirtCalc: {
    label: 'Dirt Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const gross = toFiniteNumber(data.grossMixedJuiceCalc);
      const dirt = toFiniteNumber(data.dirtPercent);
      return (gross * dirt) / 100;
    },
  },

  NetMixedJuiceCalc: {
    label: 'Net Mixed Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const gross = toFiniteNumber(data.grossMixedJuiceCalc);
      const dirt = toFiniteNumber(data.DirtCalc);
      return gross - dirt;
    },
  },

  NetMixedJuicePercentCane: {
    label: 'Net Mixed Juice (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.NetMixedJuiceCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  BagasseCalc: {
    label: 'Bagasse Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const cane = toFiniteNumber(data.caneCrushed);
      const water = toFiniteNumber(data.imbibitionWaterCalc);
      const grossJuice = toFiniteNumber(data.grossMixedJuiceCalc);
      return cane + water - grossJuice;
    },
  },

  BagassePercentCane: {
    label: 'Bagasse (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.BagasseCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  PolinBagasseCalc: {
    label: 'Pol in Bagasse Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const bagasse = toFiniteNumber(data.BagasseCalc);
      const pol = toFiniteNumber(data.bagassePol);
      return (bagasse * pol) / 100;
    },
  },

  PolinBagassePercent: {
    label: 'Pol in Bagasse (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinBagasseCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  MoistureinBagasseCalc: {
    label: 'Moisture in Bagasse Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const bagasse = toFiniteNumber(data.BagasseCalc);
      const moisture = toFiniteNumber(data.bagasseMoisture);
      return (bagasse * moisture) / 100;
    },
  },

  BrixPercentBagasse: {
    label: 'Brix (% Bagasse)',
    type: 'DERIVED',
    calculate: (data) => {
      const pol = toFiniteNumber(data.bagassePol_Avg);
      const lmBrix = toFiniteNumber(data.lastMillJuiceBrix_Avg);
      const lmPol = toFiniteNumber(data.lastMillJuicePol_Avg);
      const lmPurity = safeDivide(lmPol * 100, lmBrix);
      return safeDivide(pol * 100, lmPurity, 2);
    },
  },

  BrixinBagasse: {
    label: 'Brix in Bagasse Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const bagasse = toFiniteNumber(data.BagasseCalc);
      const brixPct = toFiniteNumber(data.BrixPercentBagasse);
      return (bagasse * brixPct) / 100;
    },
  },

  FiberPercentBagasse: {
    label: 'Fibre (% Bagasse)',
    type: 'DERIVED',
    calculate: (data) => {
      const brixPct = toFiniteNumber(data.BrixPercentBagasse);
      const moisture = toFiniteNumber(data.bagasseMoisture_Avg);
      if (brixPct === 0 && moisture === 0) return 0;
      return Number((100 - brixPct - moisture).toFixed(2));
    },
  },

  FiberinBagasse: {
    label: 'Fibre in Bagasse Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const bagasse = toFiniteNumber(data.BagasseCalc);
      const fiberPct = toFiniteNumber(data.FiberPercentBagasse);
      return (bagasse * fiberPct) / 100;
    },
  },

  FiberPercentCane: {
    label: 'Fibre (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.FiberinBagasse) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  BrixinMixedJuiceCalc: {
    label: 'Brix in Mixed Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const netJuice = toFiniteNumber(data.NetMixedJuiceCalc);
      const brix = toFiniteNumber(data.mixedJuiceBrix);
      return (netJuice * brix) / 100;
    },
  },

  BrixinMixedJuice: {
    label: 'Brix in Mixed Juice (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.BrixinMixedJuiceCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  PolinMixedJuiceCalc: {
    label: 'Pol in Mixed Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const netJuice = toFiniteNumber(data.NetMixedJuiceCalc);
      const pol = toFiniteNumber(data.mixedJuicePol);
      return (netJuice * pol) / 100;
    },
  },

  PolinMixedJuice: {
    label: 'Pol in Mixed Juice (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinMixedJuiceCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  FilterCakePrecentCane: {
    label: 'Filter Cake (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.filterCakeProduction) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  PolinFilterCakeCalc: {
    label: 'Pol in Filter Cake Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const pol = toFiniteNumber(data.filterCakePol);
      const cake = toFiniteNumber(data.filterCakeProduction);
      return (pol * cake) / 100;
    },
  },

  PolinFilterCake: {
    label: 'Pol in Filter Cake (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinFilterCakeCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  PolinClearJuiceCalc: {
    label: 'Pol in Clear Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const polMixed = toFiniteNumber(data.PolinMixedJuiceCalc);
      const polCake = toFiniteNumber(data.PolinFilterCakeCalc);
      return polMixed - polCake;
    },
  },

  PolinClearJuice: {
    label: 'Pol in Clear Juice (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinClearJuiceCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  ClearJuiceQuantity: {
    label: 'Clear Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinClearJuiceCalc) * 100,
        toFiniteNumber(data.clearJuicePol),
      ),
  },

  BrixinClearJuiceCalc: {
    label: 'Brix in Clear Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const qty = toFiniteNumber(data.ClearJuiceQuantity);
      const brix = toFiniteNumber(data.clearJuiceBrix);
      return (qty * brix) / 100;
    },
  },

  BrixinClearJuicePercentCane: {
    label: 'Brix in Clear Juice (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.BrixinClearJuiceCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  NonSugarinClearJuice: {
    label: 'Non-Sugar in Clear Juice Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const brixClear = toFiniteNumber(data.BrixinClearJuiceCalc);
      const polClear = toFiniteNumber(data.PolinClearJuiceCalc);
      return brixClear - polClear;
    },
  },

  NonSugarinFinalMolasses: {
    label: 'Non-Sugar in Final Molasses (%)',
    type: 'DERIVED',
    calculate: (data) => {
      const brix = toFiniteNumber(data.finalMolassesBrix_Avg);
      const pol = toFiniteNumber(data.finalMolassesPol_Avg);
      return Number((brix - pol).toFixed(2));
    },
  },

  EstimatedFinalMolassesCalc: {
    label: 'Estimated Final Molasses Quantity',
    type: 'ADDITIVE',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.NonSugarinClearJuice) * 100,
        toFiniteNumber(data.NonSugarinFinalMolasses),
      ),
  },

  EstimatedFinalMolasses: {
    label: 'Estimated Final Molasses (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.EstimatedFinalMolassesCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  BrixinFinalMolassesCalc: {
    label: 'Brix in Final Molasses Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const estMolasses = toFiniteNumber(data.EstimatedFinalMolassesCalc);
      const brix = toFiniteNumber(data.finalMolassesBrix);
      return (estMolasses * brix) / 100;
    },
  },

  PolinFinalMolassesCalc: {
    label: 'Pol in Final Molasses Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const estMolasses = toFiniteNumber(data.EstimatedFinalMolassesCalc);
      const pol = toFiniteNumber(data.finalMolassesPol);
      return (estMolasses * pol) / 100;
    },
  },

  PolinFinalMolasses: {
    label: 'Pol in Final Molasses (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinFinalMolassesCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  PolinCaneCalc: {
    label: 'Pol in Cane Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const polMixed = toFiniteNumber(data.PolinMixedJuiceCalc);
      const polBagasse = toFiniteNumber(data.PolinBagasseCalc);
      return polMixed + polBagasse;
    },
  },

  PolinCane: {
    label: 'Pol in Cane (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinCaneCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  UnknownLossesCalc: {
    label: 'Unknown Pol Losses Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const losses = toFiniteNumber(data.unknownLosses);
      const cane = toFiniteNumber(data.caneCrushed);
      return (losses * cane) / 100;
    },
  },

  PolUndetermined: {
    label: 'Undetermined Pol Losses (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.UnknownLossesCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  TotalSyrupCalc: {
    label: 'Total Syrup Quantity',
    type: 'ADDITIVE',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.ClearJuiceQuantity) *
          toFiniteNumber(data.clearJuiceBrix),
        toFiniteNumber(data.divertedSyrupBrix),
      ),
  },

  TotalSyrupPerCane: {
    label: 'Total Syrup (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.TotalSyrupCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  DivertedSyrupPerCane: {
    label: 'Diverted Syrup (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.divertedSyrup) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  BrixinDivertedSyrup: {
    label: 'Brix in Diverted Syrup Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const syrup = toFiniteNumber(data.divertedSyrup);
      const brix = toFiniteNumber(data.divertedSyrupBrix);
      return (syrup * brix) / 100;
    },
  },

  PolinDivertedSyrup: {
    label: 'Pol in Diverted Syrup Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const syrup = toFiniteNumber(data.divertedSyrup);
      const pol = toFiniteNumber(data.divertedSyrupPol);
      return (syrup * pol) / 100;
    },
  },

  NonSugarinDivertedSyrup: {
    label: 'Non-Sugar in Diverted Syrup Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const brix = toFiniteNumber(data.BrixinDivertedSyrup);
      const pol = toFiniteNumber(data.PolinDivertedSyrup);
      return brix - pol;
    },
  },

  PolinDivertedSyrupPerCane: {
    label: 'Pol in Diverted Syrup (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.PolinDivertedSyrup) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  TotalLossesCalc: {
    label: 'Total Pol Losses Quantity',
    type: 'DERIVED',
    calculate: (data) => {
      const bagasse = toFiniteNumber(data.PolinBagasseCalc);
      const filter = toFiniteNumber(data.PolinFilterCakeCalc);
      const molasses = toFiniteNumber(data.PolinFinalMolassesCalc);
      const unknown = toFiniteNumber(data.UnknownLossesCalc);
      const diverted = toFiniteNumber(data.PolinDivertedSyrup);
      return bagasse + filter + molasses + unknown + diverted;
    },
  },

  TotalLosses: {
    label: 'Total Pol Losses (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.TotalLossesCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  RecoveryCalc: {
    label: 'Estimated Sugar Recovery Quantity',
    type: 'ADDITIVE',
    calculate: (data) => {
      const polCane = toFiniteNumber(data.PolinCaneCalc);
      const losses = toFiniteNumber(data.TotalLossesCalc);
      return polCane - losses;
    },
  },

  Recovery: {
    label: 'Estimated Sugar Recovery (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.RecoveryCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  PolinSugar: {
    label: 'Pol in Sugar (% Cane)',
    type: 'DERIVED',
    calculate: (data) => {
      const rec = toFiniteNumber(data.Recovery);
      const polPct = toFiniteNumber(data.polPercentSugar_Avg);
      return Number(((rec * polPct) / 100).toFixed(2));
    },
  },
};
