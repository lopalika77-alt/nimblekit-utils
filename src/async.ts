export type AsyncIteratee<T, R> = (value: T, index: number, collection: readonly T[], signal?: AbortSignal) => R | Promise<R>;

export interface AsyncOptions {
  signal?: AbortSignal;
}

export interface RetryOptions extends AsyncOptions {
  retries?: number;
  delay?: number;
  factor?: number;
  maxDelay?: number;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  const error = new Error("The operation was aborted");
  error.name = "AbortError";
  throw error;
}

function toValues<T>(collection: Iterable<T> | ArrayLike<T>): T[] {
  return Array.from(collection as Iterable<T>);
}

export function mapAsync<T, R>(
  collection: Iterable<T> | ArrayLike<T>,
  callback: AsyncIteratee<T, R>,
  options: AsyncOptions & { concurrency?: number } = {}
): Promise<R[]> {
  return mapAsyncLimit(collection, callback, options.concurrency ?? Infinity, options);
}

export async function mapAsyncLimit<T, R>(
  collection: Iterable<T> | ArrayLike<T>,
  callback: AsyncIteratee<T, R>,
  concurrency = Infinity,
  options: AsyncOptions = {}
): Promise<R[]> {
  const values = toValues(collection);
  if (values.length === 0) return [];
  const limit = Math.floor(concurrency);
  if (limit < 1 || Number.isNaN(limit)) throw new RangeError("Concurrency must be a positive number");
  const results = new Array<R>(values.length);
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (true) {
      throwIfAborted(options.signal);
      const index = nextIndex++;
      if (index >= values.length) return;
      results[index] = await callback(values[index]!, index, values, options.signal);
    }
  };
  const workers = Math.min(values.length, Number.isFinite(limit) ? limit : values.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

function wait(milliseconds: number, signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);
    const onAbort = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      try { throwIfAborted(signal); } catch (error) { reject(error); }
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function retry<T>(operation: (attempt: number, signal?: AbortSignal) => T | Promise<T>, options: RetryOptions = {}): Promise<T> {
  const retries = Math.max(0, Math.floor(options.retries ?? 3));
  const initialDelay = Math.max(0, options.delay ?? 0);
  const factor = Math.max(1, options.factor ?? 2);
  const maximumDelay = Math.max(0, options.maxDelay ?? Number.POSITIVE_INFINITY);
  for (let attempt = 1; ; attempt += 1) {
    throwIfAborted(options.signal);
    try {
      return await operation(attempt, options.signal);
    } catch (error) {
      if (attempt > retries || options.signal?.aborted) throw error;
      const delay = Math.min(maximumDelay, initialDelay * factor ** (attempt - 1));
      if (delay > 0) await wait(delay, options.signal);
    }
  }
}