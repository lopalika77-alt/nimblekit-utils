import { assignSafe } from "./safe-keys.js";

export type PropertyPath = string | number | readonly (string | number)[];

const blockedPathSegments = new Set(["__proto__", "prototype", "constructor"]);

function toPath(path: PropertyPath): (string | number)[] {
  if (typeof path === "number") return [path];
  if (typeof path !== "string") {
    return path.map((segment) => typeof segment === "string" && /^\d+$/.test(segment) ? Number(segment) : segment);
  }

  return path
    .replace(/\[(\d+)\]/g, ".$1")
    .replace(/\[['"]([^'"]+)['"]\]/g, ".$1")
    .split(".")
    .filter(Boolean)
    .map((segment) => /^\d+$/.test(segment) ? Number(segment) : segment);
}

export function get<TDefault = undefined>(
  object: unknown,
  path: PropertyPath,
  defaultValue?: TDefault
): unknown | TDefault {
  let value = object;
  for (const segment of toPath(path)) {
    if (value === null || value === undefined) return defaultValue as TDefault;
    value = (value as Record<string | number, unknown>)[segment];
  }
  return value === undefined ? (defaultValue as TDefault) : value;
}

export function has(object: unknown, path: PropertyPath): boolean {
  let value = object;
  const segments = toPath(path);
  for (const segment of segments) {
    if (value === null || value === undefined || !Object.hasOwn(value, segment)) return false;
    value = (value as Record<string | number, unknown>)[segment];
  }
  return segments.length > 0;
}

export function hasIn(object: unknown, path: PropertyPath): boolean {
  let value = object;
  const segments = toPath(path);
  for (const segment of segments) {
    if (value === null || value === undefined || !(segment in Object(value))) return false;
    value = (value as Record<string | number, unknown>)[segment];
  }
  return segments.length > 0;
}

export function set<T extends object>(object: T, path: PropertyPath, value: unknown): T {
  const segments = toPath(path);
  if (segments.length === 0) return object;
  for (const segment of segments) {
    if (blockedPathSegments.has(String(segment))) return object;
  }

  let current = object as Record<string | number, unknown>;
  segments.forEach((segment, index) => {
    if (index === segments.length - 1) {
      current[segment] = value;
      return;
    }
    const nextSegment = segments[index + 1]!;
    const child = current[segment];
    if (child === null || typeof child !== "object") {
      current[segment] = typeof nextSegment === "number" ? [] : {};
    }
    current = current[segment] as Record<string | number, unknown>;
  });
  return object;
}

export function unset(object: object, path: PropertyPath): boolean {
  const segments = toPath(path);
  if (segments.length === 0 || segments.some((segment) => blockedPathSegments.has(String(segment)))) return true;
  let parent: unknown = object;
  for (const segment of segments.slice(0, -1)) {
    if (parent === null || typeof parent !== "object") return true;
    parent = (parent as Record<string | number, unknown>)[segment];
  }
  if (parent === null || typeof parent !== "object") return true;
  return delete (parent as Record<string | number, unknown>)[segments[segments.length - 1]!];
}

export function update<T extends object>(object: T, path: PropertyPath, updater: (value: unknown) => unknown): T {
  const segments = toPath(path);
  if (segments.length === 0 || segments.some((segment) => blockedPathSegments.has(String(segment)))) return object;
  return set(object, segments, updater(get(object, segments)));
}

export function pick<T extends object, K extends keyof T>(object: T, keys: readonly K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (Object.hasOwn(object, key)) assignSafe(result as Record<PropertyKey, unknown>, key, object[key]);
  }
  return result;
}

export function omit<T extends object, K extends keyof T>(object: T, keys: readonly K[]): Omit<T, K> {
  const excluded = new Set<PropertyKey>(keys);
  const result = {} as Omit<T, K>;
  for (const key of Reflect.ownKeys(object) as (keyof T)[]) {
    if (!excluded.has(key)) assignSafe(result as Record<PropertyKey, unknown>, key, object[key]);
  }
  return result;
}

export function keys(object: object | null | undefined): string[] {
  return object == null ? [] : Object.keys(object);
}

export function values<T>(object: Record<string, T> | readonly T[] | null | undefined): T[] {
  return object == null ? [] : Object.values(object);
}

export function toPairs<T>(object: Record<string, T> | null | undefined): [string, T][] {
  return object == null ? [] : Object.entries(object);
}

export const entries = toPairs;

export function fromPairs<K extends PropertyKey, V>(pairs: readonly (readonly [K, V])[]): Partial<Record<K, V>> {
  const result: Partial<Record<K, V>> = {};
  for (const [key, value] of pairs) assignSafe(result, key, value);
  return result;
}

export function assign<T extends object>(target: T, ...sources: readonly object[]): T {
  for (const source of sources) {
    for (const key of Reflect.ownKeys(source)) {
      if (Object.prototype.propertyIsEnumerable.call(source, key)) {
        assignSafe(target as Record<PropertyKey, unknown>, key, (source as Record<PropertyKey, unknown>)[key]);
      }
    }
  }
  return target;
}

export function defaults<T extends object>(target: T, ...sources: readonly object[]): T {
  for (const source of sources) {
    for (const key of Reflect.ownKeys(source)) {
      if ((target as Record<PropertyKey, unknown>)[key] === undefined && Object.prototype.propertyIsEnumerable.call(source, key)) {
        assignSafe(target as Record<PropertyKey, unknown>, key, (source as Record<PropertyKey, unknown>)[key]);
      }
    }
  }
  return target;
}

export function merge<T extends object>(target: T, ...sources: readonly object[]): T {
  const mergeInto = (destination: Record<PropertyKey, unknown>, source: object): void => {
    for (const key of Reflect.ownKeys(source)) {
      if (!Object.prototype.propertyIsEnumerable.call(source, key) || blockedPathSegments.has(String(key))) continue;
      const sourceValue = (source as Record<PropertyKey, unknown>)[key];
      const targetValue = destination[key];
      if (sourceValue !== null && typeof sourceValue === "object" && !Array.isArray(sourceValue) && !(sourceValue instanceof Date)) {
        const base = targetValue !== null && typeof targetValue === "object" ? targetValue as Record<PropertyKey, unknown> : {};
        destination[key] = base;
        mergeInto(base, sourceValue);
      } else if (Array.isArray(sourceValue)) {
        const base = Array.isArray(targetValue) ? targetValue : [];
        destination[key] = base;
        sourceValue.forEach((value, index) => {
          if (value !== null && typeof value === "object" && !Array.isArray(value)) {
            const child = base[index];
            base[index] = child !== null && typeof child === "object" ? child : {};
            mergeInto(base[index] as Record<PropertyKey, unknown>, value);
          } else if (value !== undefined) base[index] = value;
        });
      } else if (sourceValue !== undefined) destination[key] = sourceValue;
    }
  };
  for (const source of sources) mergeInto(target as Record<PropertyKey, unknown>, source);
  return target;
}

export function invert<T extends PropertyKey>(object: Record<string, T>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(object)) assignSafe(result, String(value), key);
  return result;
}

export function cloneDeep<T>(value: T): T {
  const clones = new WeakMap<object, object>();

  const clone = (current: unknown): unknown => {
    if (current === null || typeof current !== "object") return current;
    const existing = clones.get(current);
    if (existing) return existing;
    if (current instanceof Date) {
      const result = new Date(current.getTime());
      clones.set(current, result);
      return result;
    }
    if (current instanceof RegExp) {
      const result = new RegExp(current.source, current.flags);
      clones.set(current, result);
      return result;
    }

    if (current instanceof Map) {
      const result = new Map();
      clones.set(current, result);
      for (const [key, item] of current) result.set(clone(key), clone(item));
      return result;
    }
    if (current instanceof Set) {
      const result = new Set();
      clones.set(current, result);
      for (const item of current) result.add(clone(item));
      return result;
    }

    const result: object = Array.isArray(current)
      ? []
      : Object.create(Object.getPrototypeOf(current)) as object;
    clones.set(current, result);
    for (const key of Reflect.ownKeys(current)) {
      const descriptor = Object.getOwnPropertyDescriptor(current, key)!;
      if ("value" in descriptor) descriptor.value = clone(descriptor.value);
      Object.defineProperty(result, key, descriptor);
    }
    return result;
  };

  return clone(value) as T;
}