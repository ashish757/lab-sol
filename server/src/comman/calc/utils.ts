export function toFiniteNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function safeDivide(
  numerator: number,
  denominator: number,
  decimals?: number,
): number {
  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator === 0
  ) {
    return 0;
  }
  const result = numerator / denominator;
  if (!Number.isFinite(result)) return 0;
  return decimals !== undefined ? Number(result.toFixed(decimals)) : result;
}

export function parseDurationToHours(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  if (typeof value !== 'string') return 0;
  const trimmed = value.trim();
  if (!trimmed) return 0;

  if (trimmed.includes(':')) {
    const [hoursStr, minsStr] = trimmed.split(':');
    const hours = Number(hoursStr);
    const mins = Number(minsStr);
    if (!Number.isFinite(hours) || !Number.isFinite(mins)) return 0;
    return hours + mins / 60;
  }

  const numeric = Number(trimmed);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
}

export function computePurity(brix: unknown, pol: unknown): number {
  const brixVal = toFiniteNumber(brix);
  const polVal = toFiniteNumber(pol);
  return safeDivide(polVal * 100, brixVal, 2);
}

export function computeSugarRecovered(
  quantity: unknown,
  brix: unknown,
  pol: unknown,
  finalMolassesPurity: unknown,
): number {
  const qty = toFiniteNumber(quantity);
  const brixVal = toFiniteNumber(brix);
  const polVal = toFiniteNumber(pol);
  const fmPty = toFiniteNumber(finalMolassesPurity);
  const purity = safeDivide(polVal * 100, brixVal);
  if (qty === 0 || purity === 0 || fmPty >= 100) return 0;
  const numerator = ((qty * polVal) / 100) * (100 * purity - fmPty);
  const denominator = purity * (100 - fmPty);
  return safeDivide(numerator, denominator);
}

export function computeMolassesRecovered(
  quantity: unknown,
  brix: unknown,
  pol: unknown,
  finalMolassesBrix: unknown,
  finalMolassesPol: unknown,
): number {
  const qty = toFiniteNumber(quantity);
  const brixVal = toFiniteNumber(brix);
  const polVal = toFiniteNumber(pol);
  const fmNonSugar =
    toFiniteNumber(finalMolassesBrix) - toFiniteNumber(finalMolassesPol);
  return safeDivide(qty * (brixVal - polVal), fmNonSugar);
}
