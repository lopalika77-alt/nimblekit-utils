import { isEqual } from "./lang.js";

export function gt(value: any, other: any): boolean { return value > other; }
export function gte(value: any, other: any): boolean { return value >= other; }
export function lt(value: any, other: any): boolean { return value < other; }
export function lte(value: any, other: any): boolean { return value <= other; }

export function isArguments(value: unknown): value is IArguments {
  return value !== null && typeof value === "object" && Object.prototype.toString.call(value) === "[object Arguments]";
}
export function isBuffer(value: unknown): boolean {
  const buffer = (globalThis as Record<string, any>).Buffer;
  return typeof buffer !== "undefined" && buffer.isBuffer(value);
}
export function isElement(value: unknown): boolean {
  return value !== null && typeof value === "object" && (value as { nodeType?: unknown }).nodeType === 1 && typeof (value as { nodeName?: unknown }).nodeName === "string";
}
export function isLength(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
}
export function isArrayLike(value: unknown): value is { length: number } {
  return value != null && typeof value !== "function" && isLength((value as { length?: unknown }).length);
}
export function isArrayLikeObject(value: unknown): value is object & { length: number } {
  return value !== null && typeof value === "object" && isArrayLike(value);
}
export function isNative(value: unknown): boolean {
  if (typeof value !== "function") return false;
  try { return /\{\s*\[native code\]\s*\}/.test(Function.prototype.toString.call(value)); }
  catch { return false; }
}
export function isWeakMap(value: unknown): value is WeakMap<object, unknown> { return value instanceof WeakMap; }
export function isWeakSet(value: unknown): value is WeakSet<object> { return value instanceof WeakSet; }

function partialMatch(source: unknown, object: unknown, customizer?: (objectValue: unknown, sourceValue: unknown, key: PropertyKey, object: unknown, source: unknown) => boolean | undefined): boolean {
  if (Object.is(source, object)) return true;
  if (source === null || typeof source !== "object" || object === null || typeof object !== "object") return false;
  return Reflect.ownKeys(source).every((key) => {
    if (!Object.hasOwn(object, key)) return false;
    const sourceValue = (source as Record<PropertyKey, unknown>)[key];
    const objectValue = (object as Record<PropertyKey, unknown>)[key];
    const customized = customizer?.(objectValue, sourceValue, key, object, source);
    if (customized !== undefined) return customized;
    if (sourceValue !== null && typeof sourceValue === "object") return partialMatch(sourceValue, objectValue, customizer);
    return isEqual(sourceValue, objectValue);
  });
}

export function isMatch(object: unknown, source: unknown): boolean { return partialMatch(source, object); }
export function isMatchWith(object: unknown, source: unknown, customizer?: Parameters<typeof partialMatch>[2]): boolean {
  return customizer ? partialMatch(source, object, customizer) : isMatch(object, source);
}
export function isEqualWith(value: unknown, other: unknown, customizer?: (value: unknown, other: unknown) => boolean | undefined): boolean {
  const customized = customizer?.(value, other);
  return customized === undefined ? isEqual(value, other) : customized;
}

export function castArray<T>(...values: [] | [T]): T[] | unknown[] {
  if (values.length === 0) return [];
  return Array.isArray(values[0]) ? values[0] as T[] : [values[0]];
}

function cloneValue<T>(value: T, deep: boolean, customizer?: (value: unknown) => unknown): T {
  const seen = new WeakMap<object, object>();
  const copy = (current: unknown): unknown => {
    const customized = customizer?.(current);
    if (customized !== undefined) return customized;
    if (current === null || typeof current !== "object") return current;
    if (!deep) {
      if (Array.isArray(current)) return current.slice();
      if (current instanceof Date) return new Date(current.getTime());
      if (current instanceof RegExp) return new RegExp(current.source, current.flags);
      if (current instanceof Map) return new Map(current);
      if (current instanceof Set) return new Set(current);
      return Object.assign(Object.create(Object.getPrototypeOf(current)), current);
    }
    const previous = seen.get(current);
    if (previous) return previous;
    if (current instanceof Date) return new Date(current.getTime());
    if (current instanceof RegExp) return new RegExp(current.source, current.flags);
    if (current instanceof Map) {
      const result = new Map();
      seen.set(current, result);
      for (const [key, item] of current) result.set(copy(key), copy(item));
      return result;
    }
    if (current instanceof Set) {
      const result = new Set();
      seen.set(current, result);
      for (const item of current) result.add(copy(item));
      return result;
    }
    const result: object = Array.isArray(current) ? [] : Object.create(Object.getPrototypeOf(current)) as object;
    seen.set(current, result);
    for (const key of Reflect.ownKeys(current)) (result as Record<PropertyKey, unknown>)[key] = copy((current as Record<PropertyKey, unknown>)[key]);
    return result;
  };
  return copy(value) as T;
}

export function clone<T>(value: T, customizer?: (value: unknown) => unknown): T { return cloneValue(value, false, customizer); }
export function cloneWith<T>(value: T, customizer?: (value: unknown) => unknown): T { return cloneValue(value, false, customizer); }
export function cloneDeepWith<T>(value: T, customizer?: (value: unknown) => unknown): T { return cloneValue(value, true, customizer); }

export function toSafeInteger(value: unknown): number {
  const number = Number(value);
  if (Number.isNaN(number)) return 0;
  if (number === Infinity) return Number.MAX_SAFE_INTEGER;
  if (number === -Infinity) return -Number.MAX_SAFE_INTEGER;
  return Math.max(-Number.MAX_SAFE_INTEGER, Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(number)));
}