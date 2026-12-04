import { FormulaDefinition } from '../types';
import { toFiniteNumber } from '../utils';

export const storesConsumptionFormulas: Record<string, FormulaDefinition> = {
  lime: {
    label: 'Lime Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.lime),
  },
  sulphur: {
    label: 'Sulphur Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.sulphur),
  },
  ppBags: {
    label: 'PP Bags Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.ppBags),
  },
  millSanitationChemicals: {
    label: 'Mill Sanitation Chemicals',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.millSanitationChemicals),
  },
  lubricants: {
    label: 'Lubricants Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.lubricants),
  },
  grease: {
    label: 'Grease Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.grease),
  },
  phosphoricAcid: {
    label: 'Phosphoric Acid Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.phosphoricAcid),
  },
  colourPrecipitant: {
    label: 'Colour Precipitant Consumption',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.colourPrecipitant),
  },
};
