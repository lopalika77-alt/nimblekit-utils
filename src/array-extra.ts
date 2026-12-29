import { get, set, type PropertyPath } from "./object.js";
import { iteratee, type IterateeSpec } from "./util-extra.js";

const blocked = new Set(["__proto__", "prototype", "constructor"]);

function popIteratee(args: unknown[]): IterateeSpec | undefined {
  const last = args[args.length - 1];
  const shorthandPair = Array.isArray(last) && last.length === 2 && typeof last[0] === "string";
  if (typeof last === "function" || typeof last === "string" || (last !== null && typeof last === "object" && !Array.isArray(last)) || shorthandPair) {
    return args.pop() as IterateeSpec;
  }
  return undefined;
}

export function concat<T>(array: readonly T[], ...values: unknown[]): unknown[] {
  return Array.prototype.concat.call([...array], ...values) as unknown[];
}

export function differenceBy<T>(array: readonly T[], ...values: unknown[]): T[] {
  const spec = popIteratee(values);
  const callback = iteratee(spec);
  const excluded = values.flatMap((item) => Array.isArray(item) ? item : [item]).map((value) => callback(value));
  return array.filter((value) => !excluded.some((key) => Object.is(key, callback(value))));
}

export function differenceWith<T>(array: readonly T[], values: readonly unknown[], comparator: (left: T, right: unknown) => boolean): T[] {
  return array.filter((value) => !values.some((other) => comparator(value, other)));
}

export function dropWhile<T>(array: readonly T[], predicate?: IterateeSpec<T>): T[] {
  const callback = iteratee(predicate);
  let index = 0;
  while (index < array.length && callback(array[index]!, index, array)) index += 1;
  return array.slice(index);
}

export function dropRightWhile<T>(array: readonly T[], predicate?: IterateeSpec<T>): T[] {
  const callback = iteratee(predicate);
  let end = array.length;
  while (end > 0 && callback(array[end - 1]!, end - 1, array)) end -= 1;
  return array.slice(0, end);
}

export function takeWhile<T>(array: readonly T[], predicate?: IterateeSpec<T>): T[] {
  const callback = iteratee(predicate);
  let end = 0;
  while (end < array.length && callback(array[end]!, end, array)) end += 1;
  return array.slice(0, end);
}

export function takeRightWhile<T>(array: readonly T[], predicate?: IterateeSpec<T>): T[] {
  const callback = iteratee(predicate);
  let start = array.length;
  while (start > 0 && callback(array[start - 1]!, start - 1, array)) start -= 1;
  return array.slice(start);
}

export function fill<T>(array: T[], value: T, start = 0, end = array.length): T[] {
  const length = array.length;
  const from = Math.min(length, Math.max(0, start < 0 ? length + Math.trunc(start) : Math.trunc(start)));
  const to = Math.min(length, Math.max(0, end < 0 ? length + Math.trunc(end) : Math.trunc(end)));
  for (let index = from; index < to; index += 1) array[index] = value;
  return array;
}

export function findIndex<T>(array: readonly T[], predicate?: IterateeSpec<T>, fromIndex = 0): number {
  const callback = iteratee(predicate);
  let start = fromIndex < 0 ? Math.max(0, array.length + Math.trunc(fromIndex)) : Math.trunc(fromIndex);
  for (; start < array.length; start += 1) if (callback(array[start]!, start, array)) return start;
  return -1;
}

export function findLastIndex<T>(array: readonly T[], predicate?: IterateeSpec<T>, fromIndex = array.length - 1): number {
  const callback = iteratee(predicate);
  let start = fromIndex < 0 ? array.length + Math.trunc(fromIndex) : Math.min(array.length - 1, Math.trunc(fromIndex));
  for (; start >= 0; start -= 1) if (callback(array[start]!, start, array)) return start;
  return -1;
}

export function intersectionBy<T>(array: readonly T[], ...values: unknown[]): T[] {
  const spec = popIteratee(values);
  const callback = iteratee(spec);
  const sets = values.map((value) => new Set((Array.isArray(value) ? value : []).map((item) => callback(item))));
  const seen = new Set<unknown>();
  return array.filter((value) => {
    const key = callback(value);
    if (seen.has(key) || !sets.every((set) => set.has(key))) return false;
    seen.add(key);
    return true;
  });
}

export function intersectionWith<T>(array: readonly T[], ...args: unknown[]): T[] {
  const comparator = args.pop() as (left: T, right: unknown) => boolean;
  const arrays = args as readonly unknown[][];
  const result: T[] = [];
  for (const value of array) {
    if (!result.some((item) => comparator(item, value)) && arrays.every((items) => items.some((item) => comparator(value, item)))) result.push(value);
  }
  return result;
}

export function join<T>(array: readonly T[], separator = ","): string {
  return Array.prototype.join.call(array, separator);
}

export function pull<T>(array: T[], ...values: T[]): T[] {
  return pullAll(array, values);
}

export function pullAll<T>(array: T[], values: readonly T[]): T[] {
  if (values.length === 0) return array;
  const excluded = new Set(values);
  let write = 0;
  for (const value of array) if (!excluded.has(value)) array[write++] = value;
  array.length = write;
  return array;
}

export function pullAllBy<T>(array: T[], values: readonly unknown[], spec?: IterateeSpec): T[] {
  const callback = iteratee(spec);
  const excluded = values.map((value) => callback(value));
  let write = 0;
  for (const value of array) if (!excluded.some((key) => Object.is(key, callback(value)))) array[write++] = value;
  array.length = write;
  return array;
}

export function pullAllWith<T>(array: T[], values: readonly unknown[], comparator: (left: T, right: unknown) => boolean): T[] {
  let write = 0;
  for (const value of array) if (!values.some((other) => comparator(value, other))) array[write++] = value;
  array.length = write;
  return array;
}

export function pullAt<T>(array: T[], ...indexes: (number | number[])[]): T[] {
  const requested = indexes.flat().map((index) => index < 0 ? array.length + index : index);
  const removed = requested.map((index) => array[index]);
  [...new Set(requested)].filter((index) => index >= 0 && index < array.length).sort((a, b) => b - a).forEach((index) => array.splice(index, 1));
  return removed as T[];
}

export function remove<T>(array: T[], predicate?: IterateeSpec<T>): T[] {
  const callback = iteratee(predicate);
  const removed: T[] = [];
  let write = 0;
  array.forEach((value, index) => {
    if (callback(value, index, array)) removed.push(value);
    else array[write++] = value;
  });
  array.length = write;
  return removed;
}

export function reverse<T>(array: T[]): T[] { return array.reverse(); }
export function slice<T>(array: readonly T[], start = 0, end = array.length): T[] { return array.slice(start, end); }

function sortedIndexCore<T>(array: readonly T[], value: T, spec: IterateeSpec<T> | undefined, upper: boolean): number {
  const callback = iteratee(spec);
  const target = callback(value);
  let low = 0;
  let high = array.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    const current = callback(array[middle]!);
    const less = (current as any) < (target as any) || (upper && Object.is(current, target));
    if (less) low = middle + 1;
    else high = middle;
  }
  return low;
}

export function sortedIndex<T>(array: readonly T[], value: T): number { return sortedIndexCore(array, value, undefined, false); }
export function sortedIndexBy<T>(array: readonly T[], value: T, spec?: IterateeSpec<T>): number { return sortedIndexCore(array, value, spec, false); }
export function sortedLastIndex<T>(array: readonly T[], value: T): number { return sortedIndexCore(array, value, undefined, true); }
export function sortedLastIndexBy<T>(array: readonly T[], value: T, spec?: IterateeSpec<T>): number { return sortedIndexCore(array, value, spec, true); }
export function sortedIndexOf<T>(array: readonly T[], value: T): number {
  const index = sortedIndex(array, value);
  return Object.is(array[index], value) ? index : -1;
}
export function sortedLastIndexOf<T>(array: readonly T[], value: T): number {
  const index = sortedLastIndex(array, value) - 1;
  return Object.is(array[index], value) ? index : -1;
}

export function sortedUniq<T>(array: readonly T[]): T[] {
  return array.filter((value, index) => index === 0 || !Object.is(value, array[index - 1]));
}

export function sortedUniqBy<T>(array: readonly T[], spec?: IterateeSpec<T>): T[] {
  const callback = iteratee(spec);
  let previous: unknown;
  let hasPrevious = false;
  return array.filter((value, index) => {
    const key = callback(value, index, array);
    if (hasPrevious && Object.is(key, previous)) return false;
    previous = key;
    hasPrevious = true;
    return true;
  });
}

export function unionBy<T>(...args: unknown[]): T[] {
  const spec = popIteratee(args);
  const callback = iteratee(spec);
  const result: T[] = [];
  const seen = new Set<unknown>();
  for (const item of args.flatMap((value) => Array.isArray(value) ? value : [])) {
    const key = callback(item);
    if (!seen.has(key)) { seen.add(key); result.push(item as T); }
  }
  return result;
}

export function unionWith<T>(...args: unknown[]): T[] {
  const comparator = args.pop() as (left: T, right: unknown) => boolean;
  const result: T[] = [];
  for (const item of args.flatMap((value) => Array.isArray(value) ? value : [])) {
    if (!result.some((value) => comparator(value, item))) result.push(item as T);
  }
  return result;
}

export function uniqWith<T>(array: readonly T[], comparator: (left: T, right: T) => boolean): T[] {
  return array.reduce<T[]>((result, value) => {
    if (!result.some((item) => comparator(item, value))) result.push(value);
    return result;
  }, []);
}

export function xor<T>(...arrays: readonly (readonly T[])[]): T[] {
  const counts = new Map<T, number>();
  for (const array of arrays) for (const value of new Set(array)) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].filter(([, count]) => count === 1).map(([value]) => value);
}

export function xorBy<T>(...args: unknown[]): T[] {
  const spec = popIteratee(args);
  const callback = iteratee(spec);
  const groups = new Map<unknown, T[]>();
  for (const array of args as readonly unknown[][]) {
    const keys = new Set(array.map((value) => callback(value)));
    for (const key of keys) {
      const item = array.find((value) => Object.is(callback(value), key)) as T;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
  }
  return [...groups.values()].filter((items) => items.length === 1).map((items) => items[0]!);
}

export function xorWith<T>(...args: unknown[]): T[] {
  const comparator = args.pop() as (left: T, right: unknown) => boolean;
  const result: T[] = [];
  const all = (args as readonly unknown[][]).flat();
  for (const value of all) {
    const occurrenceCount = all.filter((candidate) => comparator(value as T, candidate)).length;
    if (occurrenceCount === 1 && !result.some((item) => comparator(item, value))) result.push(value as T);
  }
  return result;
}

export function unzip<T>(array: readonly (readonly T[])[]): T[][] {
  const width = Math.max(0, ...array.map((group) => group.length));
  return Array.from({ length: width }, (_, index) => array.map((group) => group[index] as T));
}

export function unzipWith<T, R>(array: readonly (readonly T[])[], iterateeFn: (...values: T[]) => R): R[] {
  return unzip(array).map((group) => iterateeFn(...group));
}

export function zipWith<T, R>(...args: unknown[]): R[] {
  const callback = args.pop() as (...values: unknown[]) => R;
  const columns = args as readonly unknown[][];
  const count = Math.max(0, ...columns.map((column) => column.length));
  return Array.from({ length: count }, (_, index) => callback(...columns.map((column) => column[index])));
}

export function zipObjectDeep(keys: readonly PropertyPath[], values: readonly unknown[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  keys.forEach((path, index) => {
    const segments = Array.isArray(path) ? path : String(path).replace(/\[(\d+)\]/g, ".$1").split(".");
    if (segments.some((segment) => blocked.has(String(segment)))) return;
    set(result, path, values[index]);
  });
  return result;
}

export function at<T>(array: readonly T[] | Record<string, unknown>, ...paths: (PropertyPath | readonly PropertyPath[])[]): unknown[] {
  const flattened = paths.flatMap((path) => Array.isArray(path) && path.length > 0 && Array.isArray(path[0]) ? path as readonly PropertyPath[] : [path as PropertyPath]);
  return flattened.map((path) => get(array, path));
}