export function isArray(value: unknown): value is unknown[] { return Array.isArray(value); }
export function isBoolean(value: unknown): value is boolean { return typeof value === "boolean"; }
export function isDate(value: unknown): value is Date { return value instanceof Date; }
export function isRegExp(value: unknown): value is RegExp { return value instanceof RegExp; }
export function isMap(value: unknown): value is Map<unknown, unknown> { return value instanceof Map; }
export function isSet(value: unknown): value is Set<unknown> { return value instanceof Set; }
export function isSymbol(value: unknown): value is symbol { return typeof value === "symbol"; }
export function isError(value: unknown): value is Error { return value instanceof Error; }
export function isArrayBuffer(value: unknown): value is ArrayBuffer { return value instanceof ArrayBuffer; }
export function isTypedArray(value: unknown): value is Exclude<ArrayBufferView, DataView> {
  return ArrayBuffer.isView(value) && !(value instanceof DataView);
}
export function isInteger(value: unknown): value is number { return typeof value === "number" && Number.isInteger(value); }
export function isSafeInteger(value: unknown): value is number { return typeof value === "number" && Number.isSafeInteger(value); }
export function isFunction(value: unknown): value is (...args: never[]) => unknown { return typeof value === "function"; }
export function isString(value: unknown): value is string { return typeof value === "string" || value instanceof String; }
export function isNumber(value: unknown): value is number { return typeof value === "number" || value instanceof Number; }
export function isNil(value: unknown): value is null | undefined { return value === null || value === undefined; }
export function isNull(value: unknown): value is null { return value === null; }
export function isUndefined(value: unknown): value is undefined { return value === undefined; }
export function isObject(value: unknown): value is object { return value !== null && (typeof value === "object" || typeof value === "function"); }
export function isObjectLike(value: unknown): value is object { return value !== null && typeof value === "object"; }
export function isPlainObject(value: unknown): value is Record<PropertyKey, unknown> {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" || Array.isArray(value)) return value.length === 0;
  if (value instanceof Map || value instanceof Set) return value.size === 0;
  if (typeof value !== "object") return true;
  return Object.keys(value).length === 0;
}
export function isNaN(value: unknown): boolean { return typeof value === "number" && Number.isNaN(value); }
export function isFinite(value: unknown): boolean { return typeof value === "number" && Number.isFinite(value); }
export function eq(value: unknown, other: unknown): boolean { return Object.is(value, other) || value === other; }
export function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "symbol") return Number.NaN;
  if (value === null) return 0;
  if (typeof value === "object") value = String(value);
  if (typeof value === "string" && value.trim() === "") return 0;
  return Number(value);
}
export function toInteger(value: unknown): number {
  const number = toNumber(value);
  if (Number.isNaN(number)) return 0;
  if (!Number.isFinite(number)) return number;
  return Math.trunc(number);
}
export function toFinite(value: unknown): number {
  const number = toNumber(value);
  if (!number || Number.isNaN(number)) return 0;
  if (number === Infinity) return Number.MAX_VALUE;
  if (number === -Infinity) return -Number.MAX_VALUE;
  return number;
}
export function toLength(value: unknown): number {
  return Math.min(Math.max(toInteger(value), 0), 4294967295);
}
export function toString(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "";
  if (typeof value === "symbol") return value.toString();
  if (Array.isArray(value)) return value.map((item) => item == null ? "" : toString(item)).join(",");
  return String(value);
}

export function isEqual(left: unknown, right: unknown): boolean {
  const seen = new WeakMap<object, object>();
  const compare = (a: unknown, b: unknown): boolean => {
    if (Object.is(a, b)) return true;
    if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    const paired = seen.get(a);
    if (paired) return paired === b;
    seen.set(a, b);
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    if (a instanceof RegExp && b instanceof RegExp) return a.source === b.source && a.flags === b.flags;
    if (a instanceof ArrayBuffer && b instanceof ArrayBuffer) {
      if (a.byteLength !== b.byteLength) return false;
      return new Uint8Array(a).every((byte, index) => byte === new Uint8Array(b)[index]);
    }
    if (a instanceof DataView && b instanceof DataView) {
      if (a.byteLength !== b.byteLength) return false;
      const left = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
      const right = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
      return left.every((byte, index) => byte === right[index]);
    }
    if (a instanceof Error && b instanceof Error) return a.name === b.name && a.message === b.message;
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      for (const [key, value] of a) {
        if (!b.has(key) || !compare(value, b.get(key))) return false;
      }
      return true;
    }
    if (a instanceof Set && b instanceof Set) {
      if (a.size !== b.size) return false;
      for (const value of a) if (!b.has(value)) return false;
      return true;
    }
    const keysA = Reflect.ownKeys(a);
    const keysB = Reflect.ownKeys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => Object.hasOwn(b, key) && compare((a as Record<PropertyKey, unknown>)[key], (b as Record<PropertyKey, unknown>)[key]));
  };
  return compare(left, right);
}