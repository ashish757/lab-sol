import { FormulaDefinition } from '../types';
import { safeDivide, toFiniteNumber } from '../utils';

export const utilityFormulas: Record<string, FormulaDefinition> = {
  powerGeneration: {
    label: 'Power Generation',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.powerGeneration),
  },
  powerExport: {
    label: 'Power Export',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.powerExport),
  },
  powerImport: {
    label: 'Power Import',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.powerImport),
  },
  powerConsumption: {
    label: 'Power Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.powerConsumption),
  },

  rawWaterConsumption: {
    label: 'Raw Water Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.rawWaterConsumption),
  },
  treatedWaterDischarge: {
    label: 'Treated Water Discharge',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.treatedWaterDischarge),
  },
  treatedWaterRecycled: {
    label: 'Treated Water Recycled',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.treatedWaterRecycled),
  },
  dmWaterConsumption: {
    label: 'DM Water Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.dmWaterConsumption),
  },
  steamGeneration: {
    label: 'Steam Generation',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.steamGeneration),
  },
  _steamFuelRatio_Product: {
    label: 'Steam Fuel Ratio Weighted Product',
    type: 'ADDITIVE',
    hidden: true,
    calculate: (data) =>
      toFiniteNumber(data.steamFuelRatio) * toFiniteNumber(data.steamGeneration),
  },
  steamFuelRatio_Avg: {
    label: 'Steam to Fuel Ratio (% Avg)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data._steamFuelRatio_Product),
        toFiniteNumber(data.steamGeneration),
        2,
      ),
  },
  powerHouseSteamConsumption: {
    label: 'Power House Steam Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.powerHouseSteamConsumption),
  },
  boilingHouseSteamConsumption: {
    label: 'Boiling House Steam Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.boilingHouseSteamConsumption),
  },
};
