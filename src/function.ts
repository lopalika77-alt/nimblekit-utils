export function once<T extends (...args: any[]) => any>(func: T): T {
  let called = false;
  let result: ReturnType<T>;
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    if (!called) {
      called = true;
      result = func.apply(this, args);
    }
    return result;
  } as T;
}

export type Memoized<T extends (...args: any[]) => any> = T & {
  cache: Map<unknown, ReturnType<T>>;
};

export function memoize<T extends (...args: any[]) => any>(
  func: T,
  resolver?: (...args: Parameters<T>) => unknown
): Memoized<T> {
  const cache = new Map<unknown, ReturnType<T>>();
  const memoized = function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    const key = resolver ? resolver(...args) : args[0];
    if (cache.has(key)) return cache.get(key)!;
    const result = func.apply(this, args);
    cache.set(key, result);
    return result;
  } as Memoized<T>;
  memoized.cache = cache;
  return memoized;
}

export type Debounced<T extends (...args: any[]) => any> = T & {
  cancel(): void;
  flush(): ReturnType<T> | undefined;
};

export function debounce<T extends (...args: any[]) => any>(func: T, wait = 0): Debounced<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: Parameters<T> | undefined;
  let lastThis: ThisParameterType<T>;
  let result: ReturnType<T> | undefined;

  const invoke = (): ReturnType<T> | undefined => {
    timer = undefined;
    if (!lastArgs) return result;
    const args = lastArgs;
    lastArgs = undefined;
    result = func.apply(lastThis, args);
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

export function flow(...functions: Array<(...args: any[]) => any>): (value: any) => any {
  return (...args: any[]) => {
    if (functions.length === 0) return args[0];
    return functions.slice(1).reduce((result, func) => func(result), functions[0]!.apply(undefined, args));
  };
}

export function flowRight(...functions: Array<(value: any) => any>): (value: any) => any {
  return flow(...functions.reverse());
}

export function identity<T>(value: T): T { return value; }
export function constant<T>(value: T): () => T { return () => value; }
export function noop(): undefined { return undefined; }
export function negate<T extends (...args: any[]) => unknown>(predicate: T): (...args: Parameters<T>) => boolean {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): boolean { return !predicate.apply(this, args); };
}

export function before<T extends (...args: any[]) => any>(count: number, func: T): T {
  let remaining = Math.max(0, Math.floor(count));
  let result: ReturnType<T>;
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    if (remaining > 1) {
      remaining -= 1;
      result = func.apply(this, args);
    }
    return result;
  } as T;
}

export function after<T extends (...args: any[]) => any>(count: number, func: T): (...args: Parameters<T>) => ReturnType<T> | undefined {
  let remaining = Math.floor(count);
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> | undefined {
    remaining -= 1;
    return remaining < 1 ? func.apply(this, args) : undefined;
  };
}

export function ary<T extends (...args: any[]) => any>(func: T, count = func.length): (...args: Parameters<T>) => ReturnType<T> {
  return function (this: ThisParameterType<T>, ...args: Parameters<T>): ReturnType<T> {
    return func.apply(this, args.slice(0, Math.max(0, count)) as Parameters<T>);
  };
}

export function unary<T extends (...args: any[]) => any>(func: T): (...args: Parameters<T>) => ReturnType<T> {
  return ary(func, 1);
}

export function throttle<T extends (...args: any[]) => any>(func: T, wait = 0): Debounced<T> {
  let lastCall = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: Parameters<T> | undefined;
  let lastThis: ThisParameterType<T>;
  let result: ReturnType<T> | undefined;
  const invoke = (): ReturnType<T> | undefined => {
    timer = undefined;
    lastCall = Date.now();
    if (lastArgs) result = func.apply(lastThis, lastArgs);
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