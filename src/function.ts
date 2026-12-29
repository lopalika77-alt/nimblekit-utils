type AnyFunction = (...args: never[]) => unknown;

export function once<T extends AnyFunction>(func: T): T {
  let called = false;
  let result: ReturnType<T>;
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    if (!called) {
      called = true;
      result = func.apply(this, args) as ReturnType<T>;
    }
    return result;
  } as T;
}

export type Memoized<T extends AnyFunction> = T & {
  cache: Map<unknown, ReturnType<T>>;
};

export function memoize<T extends AnyFunction>(
  func: T,
  resolver?: (...args: Parameters<T>) => unknown
): Memoized<T> {
  const cache = new Map<unknown, ReturnType<T>>();
  const memoized = function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    const key = resolver ? resolver(...args) : args[0];
    if (cache.has(key)) return cache.get(key)!;
    const result = func.apply(this, args) as ReturnType<T>;
    cache.set(key, result);
    return result;
  } as Memoized<T>;
  memoized.cache = cache;
  return memoized;
}

export type Debounced<T extends AnyFunction> = T & {
  cancel(): void;
  flush(): ReturnType<T> | undefined;
};

export function debounce<T extends AnyFunction>(func: T, wait = 0): Debounced<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: Parameters<T> | undefined;
  let lastThis: ThisParameterType<T>;
  let result: ReturnType<T> | undefined;

  const invoke = (): ReturnType<T> | undefined => {
    timer = undefined;
    if (!lastArgs) return result;
    const args = lastArgs;
    lastArgs = undefined;
    result = func.apply(lastThis, args) as ReturnType<T>;
    return result;
  };

  const debounced = function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> | undefined {
    lastArgs = args;
    lastThis = this;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(invoke, Math.max(0, wait));
    return result;
  } as Debounced<T>;

  debounced.cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    lastArgs = undefined;
  };
  debounced.flush = () => {
    if (timer === undefined) return result;
    clearTimeout(timer);
    return invoke();
  };
  return debounced;
}

export function flow(): (...args: unknown[]) => unknown;
export function flow<Args extends unknown[], Result>(func: (...args: Args) => Result): (...args: Args) => Result;
export function flow<Args extends unknown[], Middle, Result>(first: (...args: Args) => Middle, second: (value: Middle) => Result): (...args: Args) => Result;
export function flow<Args extends unknown[], First, Middle, Result>(first: (...args: Args) => First, second: (value: First) => Middle, third: (value: Middle) => Result): (...args: Args) => Result;
export function flow<Args extends unknown[]>(first: (...args: Args) => unknown, ...rest: Array<(value: unknown) => unknown>): (...args: Args) => unknown;
export function flow(...functions: AnyFunction[]): AnyFunction {
  return compose(functions);
}

function compose(functions: AnyFunction[]): AnyFunction {
  return ((...args: unknown[]) => {
    if (functions.length === 0) return args[0];
    const first = functions[0] as unknown as (...values: unknown[]) => unknown;
    return functions.slice(1).reduce(
      (result, func) => (func as unknown as (value: unknown) => unknown)(result),
      first(...args)
    );
  }) as AnyFunction;
}

export function flowRight<Args extends unknown[], Result>(func: (...args: Args) => Result): (...args: Args) => Result;
export function flowRight<Args extends unknown[], First, Result>(first: (value: First) => Result, second: (...args: Args) => First): (...args: Args) => Result;
export function flowRight<Args extends unknown[], First, Middle, Result>(first: (value: Middle) => Result, second: (value: First) => Middle, third: (...args: Args) => First): (...args: Args) => Result;
export function flowRight<Args extends unknown[]>(first: (...args: Args) => unknown, ...rest: Array<(value: unknown) => unknown>): (...args: Args) => unknown;
export function flowRight(): (...args: unknown[]) => unknown;
export function flowRight(...functions: AnyFunction[]): AnyFunction { return compose(functions.reverse()); }

export function identity<T>(value: T): T { return value; }
export function constant<T>(value: T): () => T { return () => value; }
export function noop(): undefined { return undefined; }
export function negate<T extends AnyFunction>(predicate: T): (...args: Parameters<T>) => boolean {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): boolean { return !predicate.apply(this, args); };
}

export function before<T extends AnyFunction>(count: number, func: T): T {
  let remaining = Math.max(0, Math.floor(count));
  let result: ReturnType<T>;
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    if (remaining > 1) {
      remaining -= 1;
      result = func.apply(this, args) as ReturnType<T>;
    }
    return result;
  } as T;
}

export function after<T extends AnyFunction>(count: number, func: T): (...args: Parameters<T>) => ReturnType<T> | undefined {
  let remaining = Math.floor(count);
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> | undefined {
    remaining -= 1;
    return remaining < 1 ? func.apply(this, args) as ReturnType<T> : undefined;
  };
}

export function ary<T extends AnyFunction>(func: T, count = func.length): (...args: Parameters<T>) => ReturnType<T> {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    return func.apply(this, args.slice(0, Math.max(0, count)) as Parameters<T>) as ReturnType<T>;
  };
}

export function unary<T extends AnyFunction>(func: T): (...args: Parameters<T>) => ReturnType<T> {
  return ary(func, 1);
}

export function throttle<T extends AnyFunction>(func: T, wait = 0): Debounced<T> {
  let lastCall = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: Parameters<T> | undefined;
  let lastThis: ThisParameterType<T>;
  let result: ReturnType<T> | undefined;
  const invoke = (): ReturnType<T> | undefined => {
    timer = undefined;
    lastCall = Date.now();
    if (lastArgs) result = func.apply(lastThis, lastArgs) as ReturnType<T>;
    lastArgs = undefined;
    return result;
  };
  const throttled = function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> | undefined {
    const remaining = Math.max(0, wait - (Date.now() - lastCall));
    lastArgs = args;
    lastThis = this;
    if (remaining === 0 && timer === undefined) return invoke();
    if (timer === undefined) timer = setTimeout(invoke, remaining);
    return result;
  } as Debounced<T>;
  throttled.cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    lastArgs = undefined;
  };
  throttled.flush = () => {
    if (timer === undefined) return result;
    clearTimeout(timer);
    return invoke();
  };
  return throttled;
}