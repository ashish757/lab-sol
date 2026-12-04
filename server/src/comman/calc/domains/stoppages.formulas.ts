import { FormulaDefinition } from '../types';
import {
  parseDurationToHours,
  safeDivide,
  toFiniteNumber,
} from '../utils';

export const massecuitesAndStoppagesFormulas: Record<string, FormulaDefinition> = {
  // --- Massecuites Pass-Throughs ---
  aMassecuite: {
    label: 'A Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.aMassecuite),
  },
  a1Massecuite: {
    label: 'A-1 Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.a1Massecuite),
  },
  bMassecuite: {
    label: 'B Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.bMassecuite),
  },
  b1Massecuite: {
    label: 'B-1 Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.b1Massecuite),
  },
  cMassecuite: {
    label: 'C Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.cMassecuite),
  },
  c1Massecuite: {
    label: 'C-1 Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.c1Massecuite),
  },
  r1Massecuite: {
    label: 'R-1 Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.r1Massecuite),
  },
  r2Massecuite: {
    label: 'R-2 Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.r2Massecuite),
  },
  r3Massecuite: {
    label: 'R-3 Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => toFiniteNumber(data.r3Massecuite),
  },

  totalMassecuite: {
    label: 'Total Massecuite',
    type: 'ADDITIVE',
    calculate: (data) => {
      return (
        toFiniteNumber(data.aMassecuite) +
        toFiniteNumber(data.a1Massecuite) +
        toFiniteNumber(data.bMassecuite) +
        toFiniteNumber(data.b1Massecuite) +
        toFiniteNumber(data.cMassecuite) +
        toFiniteNumber(data.c1Massecuite) +
        toFiniteNumber(data.r1Massecuite) +
        toFiniteNumber(data.r2Massecuite) +
        toFiniteNumber(data.r3Massecuite)
      );
    },
  },

  // --- Operating Hours & Stoppages (Hours) ---
  dayAvailableHours: {
    label: 'Available Hours',
    type: 'ADDITIVE',
    calculate: (data) =>
      Math.max(0, 24 - parseDurationToHours(data.dayUnavaliableHours)),
  },
  stopNoCane: {
    label: 'Stoppage - No Cane (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopNoCane),
  },
  stopMechanical: {
    label: 'Stoppage - Mechanical (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopMechanical),
  },
  stopElectrical: {
    label: 'Stoppage - Electrical (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopElectrical),
  },
  stopInstrumentation: {
    label: 'Stoppage - Instrumentation (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopInstrumentation),
  },
  stopProcess: {
    label: 'Stoppage - Process (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopProcess),
  },
  stopProcessMech: {
    label: 'Stoppage - Process Mechanical (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopProcessMech),
  },
  stopGenCleaning: {
    label: 'Stoppage - General Cleaning (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopGenCleaning),
  },
  stopMiscellaneous: {
    label: 'Stoppage - Miscellaneous (Hrs)',
    type: 'ADDITIVE',
    calculate: (data) => parseDurationToHours(data.stopMiscellaneous),
  },

  totalHoursLost: {
    label: 'Total Stoppage Hours Lost',
    type: 'ADDITIVE',
    calculate: (data) => {
      return (
        toFiniteNumber(data.stopNoCane) +
        toFiniteNumber(data.stopMechanical) +
        toFiniteNumber(data.stopElectrical) +
        toFiniteNumber(data.stopInstrumentation) +
        toFiniteNumber(data.stopProcess) +
        toFiniteNumber(data.stopProcessMech) +
        toFiniteNumber(data.stopGenCleaning) +
        toFiniteNumber(data.stopMiscellaneous)
      );
    },
  },
  hoursWorked: {
    label: 'Crushing Hours Worked',
    type: 'ADDITIVE',
    calculate: (data) =>
      Math.max(
        0,
        toFiniteNumber(data.dayAvailableHours) -
          toFiniteNumber(data.totalHoursLost),
      ),
  },
  hoursLostPercentAvailable: {
    label: 'Hours Lost (% Available)',
    type: 'DERIVED',
    calculate: (data) =>
      safeDivide(
        toFiniteNumber(data.totalHoursLost) * 100,
        toFiniteNumber(data.dayAvailableHours),
        2,
      ),
  },
};
