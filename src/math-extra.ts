import { iteratee, type IterateeSpec } from "./util-extra.js";

function extremum<T>(array: readonly T[], spec: IterateeSpec<T> | undefined, direction: 1 | -1): T | undefined {
  if (array.length === 0) return undefined;
  const callback = iteratee(spec);
  let selected = array[0]!;
  let selectedKey = callback(selected, 0, array);
  for (let index = 1; index < array.length; index += 1) {
    const value = array[index]!;
    const key = callback(value, index, array);
    if (key == null) continue;
    if (selectedKey == null || (direction > 0 ? key > selectedKey : key < selectedKey)) {
      selected = value;
      selectedKey = key;
    }
  }
  return selected;
}

export function max<T>(array: readonly T[]): T | undefined { return extremum(array, undefined, 1); }
export function maxBy<T>(array: readonly T[], spec?: IterateeSpec<T>): T | undefined { return extremum(array, spec, 1); }
export function min<T>(array: readonly T[]): T | undefined { return extremum(array, undefined, -1); }
export function minBy<T>(array: readonly T[], spec?: IterateeSpec<T>): T | undefined { return extremum(array, spec, -1); }

export function sumBy<T>(array: readonly T[], spec?: IterateeSpec<T>): number {
  const callback = iteratee(spec);
  return array.reduce((sum, value, index) => {
    const number = Number(callback(value, index, array));
    return sum + (Number.isNaN(number) ? 0 : number);
  }, 0);
}

export function meanBy<T>(array: readonly T[], spec?: IterateeSpec<T>): number {
  return array.length === 0 ? Number.NaN : sumBy(array, spec) / array.length;
}

export function now(): number { return Date.now(); }