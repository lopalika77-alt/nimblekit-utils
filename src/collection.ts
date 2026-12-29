import { get, type PropertyPath } from "./object.js";
import { assignSafe } from "./safe-keys.js";

export type Collection<T> = readonly T[] | Record<string, T> | string | null | undefined;
export type CollectionIteratee<T> =
  | ((value: T, indexOrKey: number | string, collection: Collection<T>) => unknown)
  | PropertyPath
  | Record<string, unknown>;

function entries<T>(collection: Collection<T>): [T, number | string][] {
  if (collection === null || collection === undefined) return [];
  if (typeof collection === "string") return [...collection].map((value, index) => [value as T, index]);
  if (Array.isArray(collection)) return collection.map((value, index) => [value as T, index]);
  return Object.keys(collection).map((key) => [(collection as Record<string, T>)[key]!, key]);
}

function matches(source: Record<string, unknown>, value: unknown): boolean {
  if (value === null || typeof value !== "object") return false;
  return Object.entries(source).every(([key, expected]) => {
    const actual = (value as Record<string, unknown>)[key];
    return Object.is(actual, expected) || (expected !== null && typeof expected === "object" && matches(expected as Record<string, unknown>, actual));
  });
}

function resolveIteratee<T>(iteratee?: CollectionIteratee<T>): (value: T, key: number | string, collection: Collection<T>) => unknown {
  if (iteratee === undefined) return (value) => value;
  if (typeof iteratee === "function") return iteratee;
  if (Array.isArray(iteratee) || typeof iteratee === "string" || typeof iteratee === "number") {
    return (value) => get(value, iteratee as PropertyPath);
  }
  return (value) => matches(iteratee as Record<string, unknown>, value);
}

export function map<T, TResult>(
  collection: Collection<T>,
  iteratee: (value: T, indexOrKey: number | string, collection: Collection<T>) => TResult
): TResult[];
export function map<T>(collection: Collection<T>, iteratee?: PropertyPath | Record<string, unknown>): unknown[];
export function map<T>(collection: Collection<T>, iteratee?: CollectionIteratee<T>): unknown[] {
  const callback = resolveIteratee(iteratee);
  return entries(collection).map(([value, key]) => callback(value, key, collection));
}

export function filter<T>(collection: Collection<T>, predicate?: CollectionIteratee<T>): T[] {
  const callback = resolveIteratee(predicate);
  return entries(collection).filter(([value, key]) => callback(value, key, collection)).map(([value]) => value);
}

export function reject<T>(collection: Collection<T>, predicate?: CollectionIteratee<T>): T[] {
  const callback = resolveIteratee(predicate);
  return entries(collection).filter(([value, key]) => !callback(value, key, collection)).map(([value]) => value);
}

export function every<T>(collection: Collection<T>, predicate?: CollectionIteratee<T>): boolean {
  const callback = resolveIteratee(predicate);
  return entries(collection).every(([value, key]) => Boolean(callback(value, key, collection)));
}

export function some<T>(collection: Collection<T>, predicate?: CollectionIteratee<T>): boolean {
  const callback = resolveIteratee(predicate);
  return entries(collection).some(([value, key]) => Boolean(callback(value, key, collection)));
}

export function find<T>(collection: Collection<T>, predicate?: CollectionIteratee<T>): T | undefined {
  const callback = resolveIteratee(predicate);
  return entries(collection).find(([value, key]) => callback(value, key, collection))?.[0];
}

export function findLast<T>(collection: Collection<T>, predicate?: CollectionIteratee<T>): T | undefined {
  const callback = resolveIteratee(predicate);
  return entries(collection).reverse().find(([value, key]) => callback(value, key, collection))?.[0];
}

export function forEach<T>(collection: Collection<T>, iteratee: CollectionIteratee<T>): Collection<T> {
  const callback = resolveIteratee(iteratee);
  for (const [value, key] of entries(collection)) {
    if (callback(value, key, collection) === false) break;
  }
  return collection;
}

export const each = forEach;

export function reduce<T, TResult>(
  collection: Collection<T>,
  iteratee: (accumulator: TResult | T, value: T, indexOrKey: number | string, collection: Collection<T>) => TResult,
  accumulator?: TResult
): TResult | T | undefined {
  const items = entries(collection);
  let index = 0;
  let result: TResult | T | undefined = accumulator;
  if (arguments.length < 3 && items.length > 0) {
    result = items[0]![0];
    index = 1;
  }
  for (; index < items.length; index += 1) {
    const [value, key] = items[index]!;
    result = iteratee(result as TResult | T, value, key, collection);
  }
  return result;
}

export function reduceRight<T, TResult>(
  collection: Collection<T>,
  iteratee: (accumulator: TResult | T, value: T, indexOrKey: number | string, collection: Collection<T>) => TResult,
  accumulator?: TResult
): TResult | T | undefined {
  const items = entries(collection).reverse();
  let index = 0;
  let result: TResult | T | undefined = accumulator;
  if (arguments.length < 3 && items.length > 0) {
    result = items[0]![0];
    index = 1;
  }
  for (; index < items.length; index += 1) {
    const [value, key] = items[index]!;
    result = iteratee(result as TResult | T, value, key, collection);
  }
  return result;
}

export function includes<T>(collection: Collection<T>, value: unknown, fromIndex = 0): boolean {
  if (typeof collection === "string") return collection.includes(String(value), fromIndex);
  if (Array.isArray(collection)) return collection.includes(value as T, fromIndex);
  return entries(collection).some(([item]) => Object.is(item, value));
}

export function size(collection: Collection<unknown>): number {
  if (collection === null || collection === undefined) return 0;
  if (collection instanceof Map || collection instanceof Set) return collection.size;
  return typeof collection === "string" || Array.isArray(collection) ? collection.length : Object.keys(collection).length;
}

export function toArray<T>(collection: Collection<T> | Map<unknown, T> | Set<T> | Iterable<T> | ArrayLike<T>): T[] {
  if (collection === null || collection === undefined) return [];
  if (collection instanceof Map) return [...collection.values()];
  if (collection instanceof Set) return [...collection];
  if (typeof collection === "string") return [...collection] as T[];
  if (Array.isArray(collection)) return [...collection];
  if (Symbol.iterator in Object(collection)) return [...collection as Iterable<T>];
  if (typeof (collection as ArrayLike<T>).length === "number") return Array.from(collection as ArrayLike<T>);
  return Object.values(collection);
}

export function countBy<T>(collection: Collection<T>, iteratee?: CollectionIteratee<T>): Record<string, number> {
  const callback = resolveIteratee(iteratee);
  const result: Record<string, number> = {};
  for (const [value, key] of entries(collection)) {
    const group = String(callback(value, key, collection));
    assignSafe(result, group, (Object.hasOwn(result, group) ? result[group]! : 0) + 1);
  }
  return result;
}

export function keyBy<T>(collection: Collection<T>, iteratee?: CollectionIteratee<T>): Record<string, T> {
  const callback = resolveIteratee(iteratee);
  const result: Record<string, T> = {};
  for (const [value, key] of entries(collection)) assignSafe(result, String(callback(value, key, collection)), value);
  return result;
}

export function flatMap<T, TResult>(collection: Collection<T>, iteratee: (value: T, index: number | string) => TResult | readonly TResult[]): TResult[] {
  return entries(collection).flatMap(([value, key]) => iteratee(value, key));
}

export function orderBy<T>(collection: Collection<T>, iteratees: readonly CollectionIteratee<T>[] = [], orders: readonly ("asc" | "desc")[] = []): T[] {
  const callbacks = (iteratees.length === 0 ? [undefined] : iteratees).map((item) => resolveIteratee(item));
  return entries(collection).map(([value, index]) => ({ value, index, criteria: callbacks.map((callback) => callback(value, index, collection)) }))
    .sort((left, right) => {
      for (let index = 0; index < left.criteria.length; index += 1) {
        const a = left.criteria[index];
        const b = right.criteria[index];
        if (Object.is(a, b)) continue;
        const direction = orders[index] === "desc" ? -1 : 1;
        if (a === undefined) return 1;
        if (b === undefined) return -1;
        if (a === null) return -direction;
        if (b === null) return direction;
        const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
        if (comparison !== 0) return comparison * direction;
      }
      return 0;
    }).map(({ value }) => value);
}