import { FormulaDefinition } from '../types';
import {
  computeMolassesRecovered,
  computePurity,
  computeSugarRecovered,
  safeDivide,
  toFiniteNumber,
} from '../utils';

export const extraAddedFormulas: Record<string, FormulaDefinition> = {
  exhaustCondensateReturn: {
    label: 'Exhaust Condensate Return',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.exhaustCondensateReturn),
  },
  PolInSugar: {
    label: 'Pol in Sugar (% Cane - Estimated)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          (toFiniteNumber(data.EstimatedRecovery) *
            toFiniteNumber(data.polPercentSugar_Avg)) /
          100
        ).toFixed(2),
      ),
  },
  EstimatedRecovery: {
    label: 'Estimated Recovery (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.RecoveryCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  UndilatedJuiceInBagassePcFibre: {
    label: 'Undiluted Juice in Bagasse (% Fibre)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.BrixPercentBagasse) * 10000,
        toFiniteNumber(data.primaryJuiceBrix_Avg) *
          toFiniteNumber(data.FiberPercentBagasse),
        2,
      ),
  },
  CrushRateInclStoppages: {
    label: 'Crush Rate per 24 Hrs (Incl. Stoppages)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.caneCrushed) * 24,
        toFiniteNumber(data.dayAvailableHours),
        2,
      ),
  },
  CrushRateExclStoppages: {
    label: 'Crush Rate per 24 Hrs (Excl. Stoppages)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.caneCrushed) * 24,
        toFiniteNumber(data.hoursWorked),
        2,
      ),
  },
  EquivalentCaneSypDiversion: {
    label: 'Equivalent Cane for Syrup Diversion',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.caneCrushed) *
          toFiniteNumber(data.DivertedSyrupPerCane),
        toFiniteNumber(data.TotalSyrupPerCane),
        2,
      ),
  },
  molassesSentOutPerCane: {
    label: 'Molasses Sent Out (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.molassesSentOut) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  imbibitionPercentFiber: {
    label: 'Imbibition (% Fibre)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.imbibitionPercentCane) * 100,
        toFiniteNumber(data.FiberPercentCane),
        2,
      ),
  },
  grossMixedJuicePerCane: {
    label: 'Gross Mixed Juice (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.grossMixedJuiceCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  DMF: {
    label: 'Dry Milling Factor (DMF)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.NetMixedJuicePercentCane) -
          toFiniteNumber(data.imbibitionPercentCane)
        ).toFixed(2),
      ),
  },
  BaggingRecovery: {
    label: 'Bagging Recovery (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.totalSugarBagged) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  NormalisedRecovery: {
    label: 'Normalised Recovery (% Cane)',
    type: 'DERIVED',
    calculate: () => 0,
  },
  AvailableSugarProcess: {
    label: 'Available Sugar in Process (Qtls)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          (toFiniteNumber(data.caneCrushed) *
            toFiniteNumber(data.EstimatedRecovery)) /
            100 -
          toFiniteNumber(data.totalSugarBagged) +
          toFiniteNumber(data.SugarRecovered)
        ).toFixed(2),
      ),
  },
  AvailableMolassesProcess: {
    label: 'Available Molasses in Process (Qtls)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          (toFiniteNumber(data.caneCrushed) *
            toFiniteNumber(data.EstimatedFinalMolasses)) /
            100 -
          toFiniteNumber(data.molassesSentOut) +
          toFiniteNumber(data.MolassesRecovered)
        ).toFixed(2),
      ),
  },

  // --- Sugar Grade Share (%) ---
  l31Per: {
    label: 'L-31 Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.l31) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  m31Per: {
    label: 'M-31 Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.m31) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  s31Per: {
    label: 'S-31 Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.s31) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  l30Per: {
    label: 'L-30 Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.l30) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  m30Per: {
    label: 'M-30 Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.m30) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  s30Per: {
    label: 'S-30 Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.s30) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  sSs31ExportPer: {
    label: 'S/SS-31 Export Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.sSs31Export) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  rawSugarPer: {
    label: 'Raw Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.rawSugar) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  llBoldPer: {
    label: 'LL Bold Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.llBold) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  brownSugarPer: {
    label: 'Brown Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.brownSugar) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  ScrapingSugarPer: {
    label: 'Scraping Sugar Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.scrapingSugar) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },
  totalSugarBaggedPer: {
    label: 'Total Sugar Bagged Share (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.totalSugarBagged) * 100,
        toFiniteNumber(data.totalSugarBagged),
        2,
      ),
  },

  // --- Sugar & Molasses Reprocessing (ADDITIVE daily quantities) ---
  SugarRecoveredWhiteSugarRemalting: {
    label: 'Sugar Recovered - White Sugar Remelting',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeSugarRecovered(
        data.remaltingWhiteSugar,
        data.remaltingWhiteSugarBrix,
        data.remaltingWhiteSugarPol,
        computePurity(data.finalMolassesBrix, data.finalMolassesPol),
      ),
  },
  MolassesRecoveredWhiteSugarRemalting: {
    label: 'Molasses Recovered - White Sugar Remelting',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeMolassesRecovered(
        data.remaltingWhiteSugar,
        data.remaltingWhiteSugarBrix,
        data.remaltingWhiteSugarPol,
        data.finalMolassesBrix,
        data.finalMolassesPol,
      ),
  },
  SugarRecoveredReprocessBrownSugar: {
    label: 'Sugar Recovered - Brown Sugar Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeSugarRecovered(
        data.reprocessBrownSugar,
        data.reprocessBrownSugarBrix,
        data.reprocessBrownSugarPol,
        computePurity(data.finalMolassesBrix, data.finalMolassesPol),
      ),
  },
  MolassesReprocessBrownSugar: {
    label: 'Molasses Recovered - Brown Sugar Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeMolassesRecovered(
        data.reprocessBrownSugar,
        data.reprocessBrownSugarBrix,
        data.reprocessBrownSugarPol,
        data.finalMolassesBrix,
        data.finalMolassesPol,
      ),
  },
  SugarRecoveredReprocessRawSugar: {
    label: 'Sugar Recovered - Raw Sugar Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeSugarRecovered(
        data.reprocessRawSugar,
        data.reprocessRawSugarBrix,
        data.reprocessRawSugarPol,
        computePurity(data.finalMolassesBrix, data.finalMolassesPol),
      ),
  },
  MolassesRecoveredReprocessRawSugar: {
    label: 'Molasses Recovered - Raw Sugar Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeMolassesRecovered(
        data.reprocessRawSugar,
        data.reprocessRawSugarBrix,
        data.reprocessRawSugarPol,
        data.finalMolassesBrix,
        data.finalMolassesPol,
      ),
  },
  SugarRecoveredReprocessScrapSugar: {
    label: 'Sugar Recovered - Scraping Sugar Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeSugarRecovered(
        data.reprocessScrapSugar,
        data.reprocessScrapingSugarBrix,
        data.reprocessScrapingSugarPol,
        computePurity(data.finalMolassesBrix, data.finalMolassesPol),
      ),
  },
  MolassesRecoveredReprocessScrapSugar: {
    label: 'Molasses Recovered - Scraping Sugar Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      computeMolassesRecovered(
        data.reprocessScrapSugar,
        data.reprocessScrapingSugarBrix,
        data.reprocessScrapingSugarPol,
        data.finalMolassesBrix,
        data.finalMolassesPol,
      ),
  },
  SugarRecovered: {
    label: 'Total Sugar Recovered from Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      toFiniteNumber(data.SugarRecoveredWhiteSugarRemalting) +
      toFiniteNumber(data.SugarRecoveredReprocessBrownSugar) +
      toFiniteNumber(data.SugarRecoveredReprocessRawSugar) +
      toFiniteNumber(data.SugarRecoveredReprocessScrapSugar),
  },
  MolassesRecovered: {
    label: 'Total Molasses Recovered from Reprocess',
    type: 'ADDITIVE',
    calculate: (data) =>
      toFiniteNumber(data.MolassesRecoveredWhiteSugarRemalting) +
      toFiniteNumber(data.MolassesReprocessBrownSugar) +
      toFiniteNumber(data.MolassesRecoveredReprocessRawSugar) +
      toFiniteNumber(data.MolassesRecoveredReprocessScrapSugar),
  },

  // --- Stores, Massecuite & Utility Ratios (DERIVED) ---
  limePerCane: {
    label: 'Lime Consumption (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.lime) * 100,
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  sulphurPerCane: {
    label: 'Sulphur Consumption (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.sulphur) * 100,
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  ppBagsPerCane: {
    label: 'PP Bags Usage (% Sugar Bagged)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.ppBags) * 100,
        toFiniteNumber(data.totalSugarBagged) * 2,
        2,
      ),
  },
  millSanitationChemicalsPerCane: {
    label: 'Mill Sanitation Chemicals per Qtl Cane',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.millSanitationChemicals),
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  lubricantsPerCane: {
    label: 'Lubricants per Qtl Cane',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.lubricants),
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  greasePerCane: {
    label: 'Grease per Qtl Cane',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.grease),
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  phosphoricAcidPerCane: {
    label: 'Phosphoric Acid per Qtl Cane',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.phosphoricAcid),
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  colourPrecipitantPerCane: {
    label: 'Colour Precipitant per Qtl Cane',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.colourPrecipitant),
        toFiniteNumber(data.caneCrushed),
        4,
      ),
  },
  aMassecuitePerCane: {
    label: 'A Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.aMassecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  a1MassecuitePerCane: {
    label: 'A-1 Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.a1Massecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  bMassecuitePerCane: {
    label: 'B Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.bMassecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  b1MassecuitePerCane: {
    label: 'B-1 Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.b1Massecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  cMassecuitePerCane: {
    label: 'C Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.cMassecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  c1MassecuitePerCane: {
    label: 'C-1 Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.c1Massecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  r1MassecuitePerCane: {
    label: 'R-1 Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.r1Massecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  r2MassecuitePerCane: {
    label: 'R-2 Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.r2Massecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  r3MassecuitePerCane: {
    label: 'R-3 Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.r3Massecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  totalMassecuitePerCane: {
    label: 'Total Massecuite (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.totalMassecuite) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  PowerGenPerTonCane: {
    label: 'Power Generation per Ton Cane (KWH/MT)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.powerGeneration),
        toFiniteNumber(data.caneCrushed) / 10,
        2,
      ),
  },
  PowerExportPerTonCane: {
    label: 'Power Export per Ton Cane (KWH/MT)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.powerExport),
        toFiniteNumber(data.caneCrushed) / 10,
        2,
      ),
  },
  powerImportPerToneCane: {
    label: 'Power Import per Ton Cane (KWH/MT)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.powerImport),
        toFiniteNumber(data.caneCrushed) / 10,
        2,
      ),
  },
  PowerConsumptionPerTonCane: {
    label: 'Power Consumption per Ton Cane (KWH/MT)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.powerConsumption),
        toFiniteNumber(data.caneCrushed) / 10,
        2,
      ),
  },
  boilingHouseSteamConsumptionPerCane: {
    label: 'Boiling House Steam (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.boilingHouseSteamConsumption) * 100,
        toFiniteNumber(data.caneCrushed) / 10,
        2,
      ),
  },
  DMWaterConsumptionPerSteam: {
    label: 'DM Water Consumption (% Steam)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.dmWaterConsumption) * 100,
        toFiniteNumber(data.steamGeneration),
        2,
      ),
  },
  CapacityUtilization: {
    label: 'Capacity Utilization (%)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.caneCrushed) * 100,
        toFiniteNumber(data.PlantCrushingCapacity),
        2,
      ),
  },
  BagasseConsumptionBoiler: {
    label: 'Bagasse Consumption - Boiler (Qtls)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.steamGeneration) * 10,
        toFiniteNumber(data.steamFuelRatio_Avg),
        2,
      ),
  },
  BagasseConsumptionRVF: {
    label: 'Bagasse Consumption - RVF (Qtls)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(((toFiniteNumber(data.caneCrushed) * 0.8) / 100).toFixed(2)),
  },
  TotalBagasseConsumption: {
    label: 'Total Bagasse Consumption (Qtls)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.BagasseConsumptionBoiler) +
          toFiniteNumber(data.BagasseConsumptionRVF)
        ).toFixed(2),
      ),
  },
  BagasseSavingCalc: {
    label: 'Bagasse Saving Quantity (Qtls)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.BagasseCalc) -
          toFiniteNumber(data.TotalBagasseConsumption)
        ).toFixed(2),
      ),
  },
  BagasseSavingPerCane: {
    label: 'Bagasse Saving (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.BagasseSavingCalc) * 100,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  ExhaustCondensateReturnPerSteam: {
    label: 'Exhaust Condensate Return (% Steam)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.exhaustCondensateReturn) * 100,
        toFiniteNumber(data.boilingHouseSteamConsumption),
        2,
      ),
  },
  WaterVacuumFilter: {
    label: 'Vacuum Filter Water',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) => toFiniteNumber(data.WaterVacuumFilter),
  },
  WaterPanA_Ref: {
    label: 'Pan A / Refinery Water',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) => toFiniteNumber(data.WaterPanA_Ref),
  },
  WaterPanB_C: {
    label: 'Pan B & C Water',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) => toFiniteNumber(data.WaterPanB_C),
  },
  WaterVacuumFilterPerCane: {
    label: 'Vacuum Filter Water (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.WaterVacuumFilter) * 1000,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  WaterPanA_RefPerCane: {
    label: 'Pan A / Refinery Water (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.WaterPanA_Ref) * 1000,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },
  WaterPanB_CPerCane: {
    label: 'Pan B & C Water (% Cane)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.WaterPanB_C) * 1000,
        toFiniteNumber(data.caneCrushed),
        2,
      ),
  },

  // --- Weighted Purity Formulas (Pol * 100 / Brix using *_Avg) ---
  primaryJuicePty: {
    label: 'Primary Juice Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.primaryJuiceBrix_Avg, data.primaryJuicePol_Avg),
  },
  MixedJuicePty: {
    label: 'Mixed Juice Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.mixedJuiceBrix_Avg, data.mixedJuicePol_Avg),
  },
  lastMillJuicePty: {
    label: 'Last Mill Juice Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.lastMillJuiceBrix_Avg, data.lastMillJuicePol_Avg),
  },
  ClearJuicePty: {
    label: 'Clear Juice Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.clearJuiceBrix_Avg, data.clearJuicePol_Avg),
  },
  divertedSyrupPty: {
    label: 'Diverted Syrup Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.divertedSyrupBrix_Avg, data.divertedSyrupPol_Avg),
  },
  unsulphuredSyrupPty: {
    label: 'Unsulphured Syrup Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(
        data.unsulphuredSyrupBrix_Avg,
        data.unsulphuredSyrupPol_Avg,
      ),
  },
  SulphuredSyrupPty: {
    label: 'Sulphured Syrup Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.sulphuredSyrupBrix_Avg, data.sulphuredSyrupPol_Avg),
  },
  filterJuicePty: {
    label: 'Filter Juice Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.filterJuiceBrix_Avg, data.filterJuicePol_Avg),
  },
  finalMolassesPty: {
    label: 'Final Molasses Purity (%)',
    type: 'DERIVED',
    calculate: (data) =>
      computePurity(data.finalMolassesBrix_Avg, data.finalMolassesPol_Avg),
  },

  // --- Purity Drop / Rise ---
  PurityDropPJtoMJ: {
    label: 'Purity Drop (Primary Juice to Mixed Juice)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.primaryJuicePty) -
          toFiniteNumber(data.MixedJuicePty)
        ).toFixed(2),
      ),
  },
  PurityRiseMJtoCJ: {
    label: 'Purity Rise (Mixed Juice to Clear Juice)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.ClearJuicePty) -
          toFiniteNumber(data.MixedJuicePty)
        ).toFixed(2),
      ),
  },
  PurityDropCJtoSyrup: {
    label: 'Purity Drop (Clear Juice to Sulphured Syrup)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.ClearJuicePty) -
          toFiniteNumber(data.SulphuredSyrupPty)
        ).toFixed(2),
      ),
  },
  PurityDropPJtoFM: {
    label: 'Purity Drop (Primary Juice to Final Molasses)',
    type: 'DERIVED',
    calculate: (data) =>
      Number(
        (
          toFiniteNumber(data.primaryJuicePty) -
          toFiniteNumber(data.finalMolassesPty)
        ).toFixed(2),
      ),
  },
};
