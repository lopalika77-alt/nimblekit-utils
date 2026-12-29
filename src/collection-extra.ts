import { get, type PropertyPath } from "./object.js";
import { flattenDeep, flattenDepth } from "./array.js";
import { iteratee, type IterateeSpec } from "./util-extra.js";
import type { Collection, CollectionIteratee } from "./collection.js";

function collectionValues<T>(collection: Collection<T>): T[] {
  if (collection == null) return [];
  if (typeof collection === "string") return [...collection] as T[];
  if (Array.isArray(collection)) return [...collection];
  return Object.keys(collection).map((key) => (collection as Record<string, T>)[key]!);
}

function collectionEntries<T>(collection: Collection<T>): [T, number | string][] {
  if (collection == null) return [];
  if (typeof collection === "string") return [...collection].map((value, index) => [value as T, index]);
  if (Array.isArray(collection)) return collection.map((value, index) => [value as T, index]);
  return Object.keys(collection).map((key) => [(collection as Record<string, T>)[key]!, key]);
}

export function eachRight<T>(collection: Collection<T>, callback: CollectionIteratee<T>): Collection<T> {
  const visit = iteratee(callback as IterateeSpec<T>);
  const items = collectionEntries(collection);
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const [value, key] = items[index]!;
    if (visit(value, key, collection) === false) break;
  }
  return collection;
}

export const forEachRight = eachRight;

export function flatMapDeep<T, R>(collection: Collection<T>, callback: (value: T, key: number | string, collection: Collection<T>) => R): R[] {
  return flattenDeep(collectionEntries(collection).map(([value, key]) => callback(value, key, collection))) as R[];
}

export function flatMapDepth<T, R>(collection: Collection<T>, callback: (value: T, key: number | string, collection: Collection<T>) => R, depth = 1): unknown[] {
  return flattenDepth(collectionEntries(collection).map(([value, key]) => callback(value, key, collection)), depth);
}

export function invokeMap<T>(collection: Collection<T>, path: PropertyPath | ((this: T, ...args: unknown[]) => unknown), ...args: unknown[]): unknown[] {
  return collectionValues(collection).map((value) => {
    if (typeof path === "function") return path.apply(value, args);
    const target = get(value, path);
    if (typeof target !== "function") return undefined;
    const segments = Array.isArray(path) ? path : String(path).replace(/\[(\d+)\]/g, ".$1").split(".");
    let parent: unknown = value;
    for (const segment of segments.slice(0, -1)) parent = get(parent, segment as PropertyPath);
    return target.apply(parent, args);
  });
}

export function sample<T>(collection: Collection<T>): T | undefined {
  const values = collectionValues(collection);
  return values.length === 0 ? undefined : values[Math.floor(Math.random() * values.length)];
}

export function sampleSize<T>(collection: Collection<T>, count = 1): T[] {
  const values = collectionValues(collection);
  const length = Math.min(values.length, Math.max(0, Math.floor(count)));
  for (let index = 0; index < length; index += 1) {
    const selected = index + Math.floor(Math.random() * (values.length - index));
    [values[index], values[selected]] = [values[selected]!, values[index]!];
  }
  return values.slice(0, length);
}

export function shuffle<T>(collection: Collection<T>): T[] {
  return sampleSize(collection, collectionValues(collection).length);
}