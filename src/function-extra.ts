import { get, type PropertyPath } from "./object.js";
import { assignSafe } from "./safe-keys.js";
import { iteratee, type IterateeSpec } from "./util-extra.js";

export const placeholder = Symbol("nimblekit.placeholder");
type AnyFunction = (...args: never[]) => unknown;
type DynamicFunction = (...args: unknown[]) => unknown;

function invoke<T extends AnyFunction>(func: T, thisArg: unknown, args: unknown[]): unknown {
  return (func as unknown as DynamicFunction).apply(thisArg, args);
}

function partialArgs(template: unknown[], actual: unknown[], fromRight = false): unknown[] {
  const result = [...template];
  let actualIndex = 0;
  for (let index = 0; index < result.length && actualIndex < actual.length; index += 1) {
    if (result[index] === placeholder) result[index] = actual[actualIndex++];
  }
  const remaining = actual.slice(actualIndex);
  return fromRight ? [...remaining, ...result] : [...result, ...remaining];
}

export function bind<T extends AnyFunction>(func: T, thisArg: ThisParameterType<T>, ...partials: unknown[]): T {
  return function (this: unknown, ...args: unknown[]) { return invoke(func, thisArg, partialArgs(partials, args)); } as unknown as T;
}

export function bindKey(object: object, key: PropertyPath, ...partials: unknown[]): DynamicFunction {
  return function (this: unknown, ...args: unknown[]) {
    const func = get(object, key);
    if (typeof func !== "function") throw new TypeError("Bound object property is not callable");
    return invoke(func as AnyFunction, object, partialArgs(partials, args));
  };
}

export function bindAll<T extends object>(object: T, ...methodNames: PropertyPath[]): T {
  const names = methodNames.length > 0 ? methodNames : Object.keys(object).filter((key) => typeof (object as Record<string, unknown>)[key] === "function");
  for (const name of names) {
    const value = get(object, name);
    if (typeof value !== "function") continue;
    const path = Array.isArray(name) ? name : String(name).split(".");
    const key = path[path.length - 1]!;
    let parent: unknown = object;
    for (const part of path.slice(0, -1)) parent = get(parent, part as PropertyPath);
    if (parent !== null && (typeof parent === "object" || typeof parent === "function")) {
      assignSafe(parent, key as PropertyKey, value.bind(object));
    }
  }
  return object;
}

export function curry<T extends AnyFunction>(func: T, arity = func.length): DynamicFunction {
  const collect = (captured: unknown[]): DynamicFunction => function (this: unknown, ...incoming: unknown[]) {
    const combined = partialArgs(captured, incoming);
    const completeCount = combined.filter((value) => value !== placeholder).length;
    return completeCount >= Math.max(0, arity) && !combined.slice(0, arity).includes(placeholder)
      ? invoke(func, this, combined)
      : collect(combined);
  };
  return collect([]);
}

export function curryRight<T extends AnyFunction>(func: T, arity = func.length): DynamicFunction {
  const collect = (captured: unknown[]): DynamicFunction => function (this: unknown, ...incoming: unknown[]) {
    const combined = [...incoming, ...captured];
    const completeCount = combined.filter((value) => value !== placeholder).length;
    return completeCount >= Math.max(0, arity) && !combined.slice(-arity).includes(placeholder)
      ? invoke(func, this, combined)
      : collect(combined);
  };
  return collect([]);
}

export function defer<T extends AnyFunction>(func: T, ...args: Parameters<T>): ReturnType<typeof setTimeout> {
  return setTimeout(() => { func(...args); }, 1);
}

export function delay<T extends AnyFunction>(func: T, wait: number, ...args: Parameters<T>): ReturnType<typeof setTimeout> {
  return setTimeout(() => { func(...args); }, Math.max(0, wait));
}

export function flip<T extends AnyFunction>(func: T): T {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) { return invoke(func, this, args.reverse()); } as unknown as T;
}

export function over(...specs: IterateeSpec[]): (...args: unknown[]) => unknown[] {
  const callbacks = specs.map((spec) => iteratee(spec));
  return (...args) => callbacks.map((callback) => callback(args[0], ...args.slice(1)));
}

export function overEvery(...specs: IterateeSpec[]): (...args: unknown[]) => boolean {
  const callbacks = specs.map((spec) => iteratee(spec));
  return (...args) => callbacks.every((callback) => callback(args[0], ...args.slice(1)));
}

export function overSome(...specs: IterateeSpec[]): (...args: unknown[]) => boolean {
  const callbacks = specs.map((spec) => iteratee(spec));
  return (...args) => callbacks.some((callback) => callback(args[0], ...args.slice(1)));
}

export function overArgs<T extends AnyFunction>(func: T, ...transforms: Array<(value: never) => unknown>): T {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    const transformed = args.map((value, index) => transforms[index] ? transforms[index]!(value as never) : value);
    return invoke(func, this, transformed) as ReturnType<T>;
  } as unknown as T;
}

export function partial<T extends AnyFunction>(func: T, ...partials: unknown[]): T {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) { return invoke(func, this, partialArgs(partials, args)); } as unknown as T;
}

export function partialRight<T extends AnyFunction>(func: T, ...partials: unknown[]): T {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    const fixed = partials.slice();
    let index = 0;
    for (let position = fixed.length - 1; position >= 0 && index < args.length; position -= 1) {
      if (fixed[position] === placeholder) fixed[position] = args[args.length - 1 - index++]!;
    }
    return invoke(func, this, [...args.slice(0, args.length - index), ...fixed]) as ReturnType<T>;
  } as unknown as T;
}

export function rearg<T extends AnyFunction>(func: T, indexes: readonly number[] | number): T {
  const positions = Array.isArray(indexes) ? indexes : [indexes];
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    const reordered = positions.map((index) => args[index < 0 ? args.length + index : index]);
    args.forEach((value, index) => { if (index >= positions.length) reordered.push(value); });
    return invoke(func, this, reordered) as ReturnType<T>;
  } as unknown as T;
}

export function rest<T extends AnyFunction>(func: T, start = Math.max(0, func.length - 1)): DynamicFunction {
  return function (this: unknown, ...args: unknown[]) {
    const head = args.slice(0, start);
    head.push(args.slice(start));
    return invoke(func, this, head);
  };
}

export function spread<T extends AnyFunction>(func: T, start = 0): DynamicFunction {
  return function (this: unknown, ...args: unknown[]) {
    const list = args[start];
    return invoke(func, this, [...args.slice(0, start), ...(Array.isArray(list) ? list : []), ...args.slice(start + 1)]);
  };
}

export function wrap<T, Args extends unknown[], R>(value: T, wrapper: (value: T, ...args: Args) => R): (...args: Args) => R;
export function wrap<T>(value: T): (...args: unknown[]) => T;
export function wrap<T, Args extends unknown[], R>(value: T, wrapper?: (value: T, ...args: Args) => R): (...args: Args) => R {
  const call = wrapper ?? ((item: T) => item as unknown as R);
  return (...args) => call(value, ...args);
}

for (const decorator of [bind, bindKey, curry, curryRight, partial, partialRight]) {
  Object.defineProperty(decorator, "placeholder", { configurable: true, value: placeholder });
}