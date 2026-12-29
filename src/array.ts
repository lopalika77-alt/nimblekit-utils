import { assignSafe } from "./safe-keys.js";

export type Iteratee<T> = (value: T, index: number) => unknown;

export function chunk<T>(array: readonly T[], size = 1): T[][] {
  const width = Math.floor(size);
  if (!Number.isFinite(width) || width < 1) return [];

  const result: T[][] = [];
  for (let index = 0; index < array.length; index += width) {
    result.push(array.slice(index, index + width));
  }
  return result;
}

export function compact<T>(array: readonly T[]): Exclude<T, false | 0 | "" | null | undefined>[] {
  return array.filter(Boolean) as Exclude<T, false | 0 | "" | null | undefined>[];
}

export function flattenDeep<T>(array: readonly (T | readonly unknown[])[]): T[] {
  const result: T[] = [];
  const ancestors = new WeakSet<object>();

  const visit = (items: readonly unknown[]): void => {
    if (ancestors.has(items)) throw new TypeError("Cannot flatten a circular array");
    ancestors.add(items);
    for (const item of items) {
      if (Array.isArray(item)) visit(item);
      else result.push(item as T);
    }
    ancestors.delete(items);
  };

  visit(array);
  return result;
}

export function uniq<T>(array: readonly T[]): T[] {
  return [...new Set(array)];
}

export function uniqBy<T>(array: readonly T[], iteratee: Iteratee<T>): T[] {
  const seen = new Set<unknown>();
  return array.filter((value, index) => {
    const key = iteratee(value, index);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function flatten<T>(array: readonly (T | readonly unknown[])[]): unknown[] {
  return array.flat(1) as unknown[];
}

export function flattenDepth(array: readonly unknown[], depth = 1): unknown[] {
  const limit = Math.max(0, Math.floor(depth));
  const result: unknown[] = [];
  const visit = (items: readonly unknown[], remaining: number): void => {
    for (const item of items) {
      if (Array.isArray(item) && remaining > 0) visit(item, remaining - 1);
      else result.push(item);
    }
  };
  visit(array, limit);
  return result;
}

export function difference<T>(array: readonly T[], ...values: readonly (readonly T[])[]): T[] {
  const excluded = new Set(values.flat());
  return array.filter((value) => !excluded.has(value));
}

export function intersection<T>(array: readonly T[], ...values: readonly (readonly T[])[]): T[] {
  if (values.length === 0) return uniq(array);
  const sets = values.map((items) => new Set(items));
  return uniq(array).filter((value) => sets.every((set) => set.has(value)));
}

export function union<T>(...arrays: readonly (readonly T[])[]): T[] {
  return uniq(arrays.flat());
}

export function without<T>(array: readonly T[], ...values: readonly T[]): T[] {
  const excluded = new Set(values);
  return array.filter((value) => !excluded.has(value));
}

export function take<T>(array: readonly T[], count = 1): T[] {
  return array.slice(0, Math.max(0, Math.floor(count)));
}

export function drop<T>(array: readonly T[], count = 1): T[] {
  return array.slice(Math.max(0, Math.floor(count)));
}

export function takeRight<T>(array: readonly T[], count = 1): T[] {
  const amount = Math.max(0, Math.floor(count));
  return amount === 0 ? [] : array.slice(-amount);
}

export function dropRight<T>(array: readonly T[], count = 1): T[] {
  const amount = Math.max(0, Math.floor(count));
  return amount === 0 ? array.slice() : array.slice(0, -amount);
}

export function head<T>(array: readonly T[]): T | undefined {
  return array[0];
}

export const first = head;

export function last<T>(array: readonly T[]): T | undefined {
  return array[array.length - 1];
}

export function initial<T>(array: readonly T[]): T[] {
  return array.slice(0, -1);
}

export function tail<T>(array: readonly T[]): T[] {
  return array.slice(1);
}

export function nth<T>(array: readonly T[], index = 0): T | undefined {
  const position = Math.trunc(index);
  return array[position < 0 ? array.length + position : position];
}

export function indexOf<T>(array: readonly T[], value: T, fromIndex = 0): number {
  return array.indexOf(value, fromIndex);
}

export function lastIndexOf<T>(array: readonly T[], value: T, fromIndex = array.length - 1): number {
  return array.lastIndexOf(value, fromIndex);
}

export function zip(...arrays: readonly (readonly unknown[])[]): unknown[][] {
  const length = Math.max(0, ...arrays.map((array) => array.length));
  return Array.from({ length }, (_, index) => arrays.map((array) => array[index]));
}

export function zipObject<K extends PropertyKey, V>(keys: readonly K[], values: readonly V[]): Partial<Record<K, V>> {
  const result: Partial<Record<K, V>> = {};
  keys.forEach((key, index) => { assignSafe(result, key, values[index]); });
  return result;
}

export function partition<T>(array: readonly T[], predicate: Iteratee<T>): [T[], T[]] {
  const truthy: T[] = [];
  const falsy: T[] = [];
  array.forEach((value, index) => (predicate(value, index) ? truthy : falsy).push(value));
  return [truthy, falsy];
}

export function groupBy<T>(array: readonly T[], iteratee: Iteratee<T>): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  array.forEach((value, index) => {
    const key = String(iteratee(value, index));
    if (!Object.hasOwn(groups, key)) assignSafe(groups, key, []);
    groups[key]!.push(value);
  });
  return groups;
}

export function sortBy<T>(array: readonly T[], iteratee: Iteratee<T>): T[] {
  return array
    .map((value, index) => ({ value, index, key: iteratee(value, index) }))
    .sort((left, right) => {
      if (Object.is(left.key, right.key)) return left.index - right.index;
      if (left.key === undefined) return 1;
      if (right.key === undefined) return -1;
      if (left.key === null) return -1;
      if (right.key === null) return 1;
      if (typeof left.key === "number" && typeof right.key === "number") {
        return left.key - right.key || left.index - right.index;
      }
      return String(left.key).localeCompare(String(right.key)) || left.index - right.index;
    })
    .map(({ value }) => value);
}
