export const blockedPathSegments = new Set(["__proto__", "prototype", "constructor"]);

export function assignSafe(target: object, key: PropertyKey, value: unknown): void {
  const object = target as Record<PropertyKey, unknown>;
  if (key === "__proto__") {
    Object.defineProperty(object, key, { configurable: true, enumerable: true, writable: true, value });
  } else {
    object[key] = value;
  }
}