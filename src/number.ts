export function clamp(value: number, lower?: number, upper?: number): number {
  if (upper === undefined) {
    upper = lower ?? value;
    lower = 0;
  }
  lower ??= 0;
  if (lower > upper) [lower, upper] = [upper, lower];
  return Math.max(lower, Math.min(value, upper));
}

export function inRange(value: number, start: number, end?: number): boolean {
  let lower = start;
  let upper = end ?? start;
  if (end === undefined) {
    lower = 0;
  }
  if (lower > upper) [lower, upper] = [upper, lower];
  return value >= lower && value < upper;
}

export function random(min = 0, max?: number, floating = false): number {
  if (max === undefined) {
    max = min;
    min = 0;
  }
  if (max < min) [min, max] = [max, min];
  if (floating) return min + Math.random() * (max - min);
  return Math.floor(min + Math.random() * (max - min + 1));
}

export function add(left: number, right: number): number { return left + right; }
export function subtract(left: number, right: number): number { return left - right; }
export function multiply(left: number, right: number): number { return left * right; }
export function divide(left: number, right: number): number { return left / right; }
export function ceil(value: number, precision = 0): number {
  const factor = 10 ** precision;
  return Math.ceil(value * factor) / factor;
}
export function floor(value: number, precision = 0): number {
  const factor = 10 ** precision;
  return Math.floor(value * factor) / factor;
}
export function round(value: number, precision = 0): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
export function mean(values: readonly number[]): number {
  return values.length === 0 ? Number.NaN : sum(values) / values.length;
}