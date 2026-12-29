import { get, type PropertyPath } from "./object.js";
import { isEqual } from "./lang.js";

export type IterateeSpec<T = unknown> =
  | ((value: T, ...args: never[]) => unknown)
  | PropertyPath
  | readonly [PropertyPath, unknown]
  | Record<string, unknown>;

function isMatch(source: unknown, object: unknown): boolean {
  if (Object.is(source, object)) return true;
  if (source === null || typeof source !== "object") return false;
  if (object === null || typeof object !== "object") return false;
  return Reflect.ownKeys(source).every((key) => {
    if (!Object.hasOwn(object, key)) return false;
    const expected = (source as Record<PropertyKey, unknown>)[key];
    const actual = (object as Record<PropertyKey, unknown>)[key];
    return expected !== null && typeof expected === "object"
      ? isMatch(expected, actual)
      : isEqual(expected, actual);
  });
}

export function matches(source: Record<string, unknown>): (value: unknown) => boolean {
  return (value) => isMatch(source, value);
}

export function matchesProperty(path: PropertyPath, source: unknown): (value: unknown) => boolean {
  return (value) => isEqual(get(value, path), source);
}

export function iteratee<T = unknown>(spec?: IterateeSpec<T>): (value: T, ...args: unknown[]) => unknown {
  if (spec === undefined) return (value) => value;
  if (typeof spec === "function") return spec as (value: T, ...args: unknown[]) => unknown;
  if (Array.isArray(spec) && spec.length === 2) return matchesProperty(spec[0] as PropertyPath, spec[1]);
  if (typeof spec === "string" || typeof spec === "number" || Array.isArray(spec)) {
    return (value) => get(value, spec as PropertyPath);
  }
  return matches(spec as Record<string, unknown>);
}

export function property(path: PropertyPath): (object: unknown) => unknown {
  return (object) => get(object, path);
}

export function propertyOf(object: unknown): (path: PropertyPath) => unknown {
  return (path) => get(object, path);
}

export function method(path: PropertyPath, ...args: unknown[]): (object: unknown) => unknown {
  return (object) => {
    const target = get(object, path);
    if (typeof target !== "function") return undefined;
    let parent = object;
    const parts = Array.isArray(path) ? path : String(path).replace(/\[(\d+)\]/g, ".$1").split(".");
    for (const part of parts.slice(0, -1)) parent = get(parent, part as PropertyPath);
    return target.apply(parent, args);
  };
}

export function methodOf(object: unknown, ...args: unknown[]): (path: PropertyPath) => unknown {
  return (path) => method(path, ...args)(object);
}

export function attempt<Args extends unknown[], T>(func: (...args: Args) => T, ...args: Args): T | Error {
  try {
    return func(...args);
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

export function defaultTo<T, D>(value: T, defaultValue: D): Exclude<T, null | undefined> | D {
  return value == null || (typeof value === "number" && Number.isNaN(value)) ? defaultValue : value as Exclude<T, null | undefined>;
}

export function conformsTo(object: unknown, source: Record<string, (value: unknown) => boolean>): boolean {
  if (object == null) return Object.keys(source).length === 0;
  return Object.keys(source).every((key) => typeof source[key] === "function" && source[key]((object as Record<string, unknown>)[key]));
}

export function conforms(source: Record<string, (value: unknown) => boolean>): (object: unknown) => boolean {
  return (object) => conformsTo(object, source);
}

export function cond<T, R>(pairs: readonly (readonly [(value: T) => unknown, (value: T) => R])[]): (value: T) => R | undefined {
  return (value) => {
    for (const [predicate, action] of pairs) if (predicate(value)) return action(value);
    return undefined;
  };
}

export function nthArg(index = 0): (...args: unknown[]) => unknown {
  return (...args) => args[index < 0 ? args.length + index : index];
}

export function range(start: number, end?: number, step?: number): number[] {
  let lower = end === undefined ? 0 : start;
  let upper = end === undefined ? start : end;
  let increment = step === undefined ? (lower < upper ? 1 : -1) : step;
  if (increment === 0 || !Number.isFinite(increment)) return [];
  const length = Math.max(0, Math.ceil((upper - lower) / increment));
  if (!Number.isFinite(length) || length > 1_000_000) throw new RangeError("Range is too large");
  return Array.from({ length }, (_, index) => lower + index * increment);
}

export function rangeRight(start: number, end?: number, step?: number): number[] {
  return range(start, end, step).reverse();
}

export function times<T = number>(count: number, callback: (index: number) => T = ((index) => index as T)): T[] {
  const length = Math.min(1_000_000, Math.max(0, Math.floor(count)));
  return Array.from({ length }, (_, index) => callback(index));
}

let idCounter = 0;
export function uniqueId(prefix = ""): string {
  idCounter += 1;
  return `${prefix}${idCounter}`;
}

export function stubArray(): never[] { return []; }
export function stubFalse(): false { return false; }
export function stubObject(): Record<string, never> { return {}; }
export function stubString(): string { return ""; }
export function stubTrue(): true { return true; }

export function mixin<T extends object, S extends object>(target: T, source: S): T & S;
export function mixin(target: object, source: object): object {
  for (const key of Object.keys(source)) {
    const value = (source as Record<string, unknown>)[key];
    if (typeof value === "function") Object.defineProperty(target, key, { configurable: true, writable: true, value });
  }
  return target;
}

export function noConflict(this: unknown): unknown { return this; }

export const templateSettings = {
  escape: /<%-([\s\S]+?)%>/g,
  evaluate: /<%([\s\S]+?)%>/g,
  interpolate: /<%=([\s\S]+?)%>/g,
  variable: "",
  imports: { _: undefined as unknown }
};

function escapeHtml(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]!);
}

export function template(text: string, options: Partial<typeof templateSettings> = {}): ((data?: Record<string, unknown>) => string) & { source: string } {
  const settings = { ...templateSettings, ...options };
  const matcher = /<%-([\s\S]+?)%>|<%=([\s\S]+?)%>|<%([\s\S]+?)%>/g;
  const statements: string[] = ["let __p = \"\";"];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = matcher.exec(text)) !== null) {
    const literal = text.slice(cursor, match.index);
    if (literal) statements.push(`__p += ${JSON.stringify(literal)};`);
    if (match[1] !== undefined) statements.push(`__p += __escape(${match[1].trim()});`);
    else if (match[2] !== undefined) statements.push(`__p += String((${match[2].trim()}) ?? \"\");`);
    else statements.push(match[3]!);
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) statements.push(`__p += ${JSON.stringify(text.slice(cursor))};`);
  statements.push("return __p;");
  const variable = /^[A-Za-z_$][\w$]*$/.test(settings.variable) ? settings.variable : "data";
  const source = `function(${variable}){with(${variable}||{}){${statements.join("\n")}}}`;
  const renderer = Function("__escape", `return (${source})`)(escapeHtml) as (data?: Record<string, unknown>) => string;
  Object.defineProperty(renderer, "source", { value: source, enumerable: true });
  return renderer as typeof renderer & { source: string };
}

export const VERSION = "4.17.21-compatible";