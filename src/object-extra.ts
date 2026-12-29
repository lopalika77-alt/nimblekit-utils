import { get, set, update, type PropertyPath } from "./object.js";
import { iteratee, type IterateeSpec } from "./util-extra.js";

const blocked = new Set(["__proto__", "prototype", "constructor"]);
type AnyRecord = Record<PropertyKey, any>;

function enumerableKeys(object: object | null | undefined, inherited = false): PropertyKey[] {
  if (object == null) return [];
  const keys: PropertyKey[] = [];
  for (const key in object) if (inherited || Object.hasOwn(object, key)) keys.push(key);
  return keys;
}

export function assignIn<T extends object>(target: T, ...sources: readonly object[]): T {
  for (const source of sources) for (const key of enumerableKeys(source, true)) (target as AnyRecord)[key] = (source as AnyRecord)[key];
  return target;
}

export const extend = assignIn;

export function assignWith<T extends object>(target: T, ...args: unknown[]): T {
  const customizer = typeof args[args.length - 1] === "function" ? args.pop() as (target: unknown, source: unknown, key: PropertyKey, object: T, sourceObject: object) => unknown : undefined;
  for (const source of args as object[]) {
    for (const key of Reflect.ownKeys(source)) {
      if (!Object.prototype.propertyIsEnumerable.call(source, key)) continue;
      const src = (source as AnyRecord)[key];
      const customized = customizer?.((target as AnyRecord)[key], src, key, target, source);
      const value = customized === undefined ? src : customized;
      (target as AnyRecord)[key] = value;
    }
  }
  return target;
}

export function assignInWith<T extends object>(target: T, ...args: unknown[]): T {
  const customizer = typeof args[args.length - 1] === "function" ? args.pop() as (target: unknown, source: unknown, key: PropertyKey, object: T, sourceObject: object) => unknown : undefined;
  for (const source of args as object[]) {
    for (const key of enumerableKeys(source, true)) {
      const src = (source as AnyRecord)[key];
      const customized = customizer?.((target as AnyRecord)[key], src, key, target, source);
      const value = customized === undefined ? src : customized;
      (target as AnyRecord)[key] = value;
    }
  }
  return target;
}

export const extendWith = assignInWith;

export function create<T extends object>(prototype: T | null, properties?: object): T {
  return Object.assign(Object.create(prototype) as T, properties);
}

export function defaultsDeep<T extends object>(target: T, ...sources: readonly object[]): T {
  const applyDefaults = (destination: AnyRecord, source: object): void => {
    for (const key of enumerableKeys(source)) {
      if (blocked.has(String(key))) continue;
      const src = (source as AnyRecord)[key];
      const current = destination[key];
      if (current === undefined) {
        destination[key] = src && typeof src === "object" ? (Array.isArray(src) ? [] : {}) : src;
        if (src && typeof src === "object") applyDefaults(destination[key], src);
      } else if (src && typeof src === "object" && current && typeof current === "object") applyDefaults(current, src);
    }
  };
  for (const source of sources) applyDefaults(target as AnyRecord, source);
  return target;
}

export function keysIn(object: object | null | undefined): string[] { return enumerableKeys(object, true).map(String); }
export function valuesIn<T = unknown>(object: object | null | undefined): T[] { return keysIn(object).map((key) => (object as AnyRecord)[key] as T); }
export function entriesIn<T = unknown>(object: object | null | undefined): [string, T][] { return keysIn(object).map((key) => [key, (object as AnyRecord)[key] as T]); }
export const toPairsIn = entriesIn;

export function functions(object: object | null | undefined): string[] {
  return Object.keys(object ?? {}).filter((key) => typeof (object as AnyRecord)[key] === "function").sort();
}
export function functionsIn(object: object | null | undefined): string[] {
  return keysIn(object).filter((key) => typeof (object as AnyRecord)[key] === "function").sort();
}

export function findKey<T extends object>(object: T, predicate?: IterateeSpec): string | undefined {
  const callback = iteratee(predicate);
  return Object.keys(object).find((key) => callback((object as AnyRecord)[key], key, object));
}
export function findLastKey<T extends object>(object: T, predicate?: IterateeSpec): string | undefined {
  const callback = iteratee(predicate);
  return Object.keys(object).reverse().find((key) => callback((object as AnyRecord)[key], key, object));
}

function iterateObject<T extends object>(object: T, callback: IterateeSpec, inherited: boolean, reverse: boolean): T {
  const visit = iteratee(callback);
  const keys = enumerableKeys(object, inherited);
  if (reverse) keys.reverse();
  for (const key of keys) if (visit((object as AnyRecord)[key], String(key), object) === false) break;
  return object;
}

export function forIn<T extends object>(object: T, callback: IterateeSpec): T { return iterateObject(object, callback, true, false); }
export function forInRight<T extends object>(object: T, callback: IterateeSpec): T { return iterateObject(object, callback, true, true); }
export function forOwn<T extends object>(object: T, callback: IterateeSpec): T { return iterateObject(object, callback, false, false); }
export function forOwnRight<T extends object>(object: T, callback: IterateeSpec): T { return iterateObject(object, callback, false, true); }

export function invertBy(object: Record<string, unknown>, spec?: IterateeSpec): Record<string, string[]> {
  const callback = iteratee(spec);
  const result: Record<string, string[]> = Object.create(null) as Record<string, string[]>;
  for (const [key, value] of Object.entries(object)) (result[String(callback(value, key, object))] ??= []).push(key);
  return result;
}

export function invoke(object: unknown, path: PropertyPath, ...args: unknown[]): unknown {
  const target = get(object, path);
  if (typeof target !== "function") return undefined;
  const parts = Array.isArray(path) ? path : String(path).replace(/\[(\d+)\]/g, ".$1").split(".");
  let parent = object;
  for (const part of parts.slice(0, -1)) parent = get(parent, part as PropertyPath);
  return target.apply(parent, args);
}

export function mapKeys<T extends object>(object: T, spec?: IterateeSpec): Record<string, unknown> {
  const callback = iteratee(spec);
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(object)) result[String(callback((object as AnyRecord)[key], key, object))] = (object as AnyRecord)[key];
  return result;
}
export function mapValues<T extends object>(object: T, spec?: IterateeSpec): Record<string, unknown> {
  const callback = iteratee(spec);
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(object)) result[key] = callback((object as AnyRecord)[key], key, object);
  return result;
}

export function mergeWith<T extends object>(target: T, ...args: unknown[]): T {
  const customizer = typeof args[args.length - 1] === "function" ? args.pop() as (targetValue: unknown, sourceValue: unknown, key: PropertyKey, object: object, source: object) => unknown : undefined;
  const mergeInto = (destination: AnyRecord, source: object): void => {
    for (const key of enumerableKeys(source)) {
      if (blocked.has(String(key))) continue;
      const src = (source as AnyRecord)[key];
      const current = destination[key];
      const customized = customizer?.(current, src, key, destination, source);
      if (customized !== undefined) { destination[key] = customized; continue; }
      if (Array.isArray(src)) {
        const output = Array.isArray(current) ? current : [];
        destination[key] = output;
        src.forEach((value, index) => {
          if (value && typeof value === "object") {
            const child = output[index] && typeof output[index] === "object" ? output[index] as AnyRecord : Array.isArray(value) ? [] : {};
            output[index] = child;
            mergeInto(child, value);
          } else if (value !== undefined) output[index] = value;
        });
      } else if (src && typeof src === "object" && !(src instanceof Date) && !(src instanceof RegExp) && !(src instanceof Map) && !(src instanceof Set)) {
        const output = current && typeof current === "object" ? current as AnyRecord : {};
        destination[key] = output;
        mergeInto(output, src);
      } else if (src !== undefined) destination[key] = src;
    }
  };
  for (const source of args as object[]) mergeInto(target as AnyRecord, source);
  return target;
}

export function omitBy<T extends object>(object: T, predicate?: IterateeSpec): Partial<T> {
  const callback = iteratee(predicate);
  const result: Partial<T> = {};
  for (const key of Object.keys(object) as (keyof T)[]) if (!callback(object[key], String(key), object)) result[key] = object[key];
  return result;
}

export function pickBy<T extends object>(object: T, predicate?: IterateeSpec): Partial<T> {
  const callback = iteratee(predicate ?? ((value) => value));
  const result: Partial<T> = {};
  for (const key of Object.keys(object) as (keyof T)[]) if (callback(object[key], String(key), object)) result[key] = object[key];
  return result;
}

export function setWith<T extends object>(object: T, path: PropertyPath, value: unknown, customizer?: (value: unknown, key: string | number, object: object) => unknown): T {
  if (!customizer) return set(object, path, value);
  const parts = Array.isArray(path) ? [...path] : String(path).replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean).map((part) => /^\d+$/.test(part) ? Number(part) : part);
  if (parts.some((part) => blocked.has(String(part)))) return object;
  let current = object as AnyRecord;
  parts.forEach((part, index) => {
    if (index === parts.length - 1) current[part] = value;
    else {
      const child = customizer(current[part], part, current) ?? (typeof parts[index + 1] === "number" ? [] : {});
      current[part] = child;
      current = child as AnyRecord;
    }
  });
  return object;
}

export function updateWith<T extends object>(object: T, path: PropertyPath, updater: (value: unknown) => unknown, customizer?: (value: unknown, key: string | number, object: object) => unknown): T {
  if (!customizer) return update(object, path, updater);
  const oldValue = get(object, path);
  return setWith(object, path, updater(oldValue), customizer);
}

export function transform<T, R>(object: T, iterateeFn: (accumulator: R, value: unknown, key: string | number, object: T) => unknown, accumulator?: R): R {
  const result = (accumulator ?? (Array.isArray(object) ? [] : {})) as R;
  if (object == null) return result;
  const keys = Array.isArray(object) ? object.map((_, index) => index) : Object.keys(Object(object));
  for (const key of keys) if (iterateeFn(result, (object as AnyRecord)[key], key, object) === false) break;
  return result;
}

export function toPlainObject<T>(value: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (value == null) return result;
  for (const key in Object(value)) result[key] = (value as AnyRecord)[key];
  return result;
}

export function toPath(path: PropertyPath): (string | number)[] {
  if (typeof path !== "string") return Array.isArray(path) ? [...path] as (string | number)[] : [path as number];
  const normalized = path.replace(/\[(?:"([^"]*)"|'([^']*)'|(-?\d+))\]/g, (_match, doubleQuoted: string | undefined, singleQuoted: string | undefined, index: string | undefined) => `.${doubleQuoted ?? singleQuoted ?? index}`);
  return normalized.split(".").filter(Boolean).map((part) => /^-?\d+$/.test(part) ? Number(part) : part);
}

export function result<T = unknown>(object: unknown, path: PropertyPath, defaultValue?: unknown): T | undefined {
  const parts = toPath(path);
  let parent: unknown = object;
  let value: unknown = object;
  for (const part of parts) {
    parent = value;
    value = value == null ? undefined : (value as AnyRecord)[part];
  }
  if (value === undefined) value = defaultValue;
  return (typeof value === "function" ? value.call(parent) : value) as T | undefined;
}