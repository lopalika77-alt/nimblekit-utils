import { at } from "./array-extra.js";
import type { PropertyPath } from "./object.js";
import { iteratee, type IterateeSpec } from "./util-extra.js";

type Action = (value: unknown) => unknown;
type LazyKind = "map" | "filter" | "take" | "drop";
interface LazyAction {
  kind: LazyKind;
  callback?: (value: unknown, index: number, collection: readonly unknown[]) => unknown;
  count?: number;
  run: Action;
}
type PipelineAction = Action | LazyAction;
type ChainItem<T> = T extends readonly (infer Item)[] ? Item : T extends string ? string : T extends Record<string, infer Item> ? Item : unknown;
type IterateeShorthand = PropertyPath | readonly [PropertyPath, unknown] | Record<string, unknown>;

function isLazyAction(action: PipelineAction): action is LazyAction {
  return typeof action !== "function";
}

function runLazyPipeline(input: readonly unknown[], actions: readonly LazyAction[]): unknown[] {
  if (actions.some((action) => action.kind === "take" && (action.count ?? 1) <= 0)) return [];
  const indexes = actions.map(() => 0);
  const output: unknown[] = [];
  let stop = false;
  for (const original of input) {
    let value = original;
    let included = true;
    let stopAfterCurrent = false;
    for (let actionIndex = 0; actionIndex < actions.length; actionIndex += 1) {
      const action = actions[actionIndex]!;
      const index = indexes[actionIndex]!;
      if (action.kind === "map") {
        indexes[actionIndex] = index + 1;
        value = action.callback!(value, index, input);
      } else if (action.kind === "filter") {
        indexes[actionIndex] = index + 1;
        if (!action.callback!(value, index, input)) { included = false; break; }
      } else if (action.kind === "drop") {
        indexes[actionIndex] = index + 1;
        if (index < (action.count ?? 1)) { included = false; break; }
      } else {
        if (index >= (action.count ?? 1)) { included = false; stop = true; break; }
        indexes[actionIndex] = index + 1;
        if (index + 1 >= (action.count ?? 1)) stopAfterCurrent = true;
      }
    }
    if (included) output.push(value);
    if (stop || stopAfterCurrent) break;
  }
  return output;
}

export class LodashWrapper implements Iterable<unknown> {
  private readonly wrapped: unknown;
  private readonly actions: readonly PipelineAction[];
  private readonly explicit: boolean;
  private iteratorIndex = 0;

  constructor(value: unknown, explicit = false, actions: readonly PipelineAction[] = []) {
    this.wrapped = value;
    this.explicit = explicit;
    this.actions = actions;
  }

  value(): unknown {
    let result = this.wrapped;
    let lazyActions: LazyAction[] = [];
    const flush = (): void => {
      if (lazyActions.length === 0) return;
      if (Array.isArray(result)) result = runLazyPipeline(result, lazyActions);
      else result = lazyActions.reduce((value, action) => action.run(value), result);
      lazyActions = [];
    };
    for (const action of this.actions) {
      if (isLazyAction(action)) lazyActions.push(action);
      else {
        flush();
        result = action(result);
      }
    }
    flush();
    return result;
  }
  valueOf(): unknown { return this.value(); }
  toJSON(): unknown { return this.value(); }
  toString(): string { return String(this.value()); }
  chain(): LodashWrapper { return new LodashWrapper(this.wrapped, true, this.actions); }
  tap(interceptor: (value: unknown) => unknown): LodashWrapper { return this.addAction((value) => { interceptor(value); return value; }); }
  thru(interceptor: (value: unknown) => unknown): LodashWrapper { return this.addAction(interceptor); }
  commit(): LodashWrapper { return new LodashWrapper(this.value(), this.explicit); }
  plant(value: unknown): LodashWrapper { return new LodashWrapper(value, this.explicit, this.actions); }
  reverse(): LodashWrapper { return this.thru((value) => Array.isArray(value) ? value.reverse() : value); }
  at(...paths: (PropertyPath | readonly PropertyPath[])[]): LodashWrapper { return this.thru((value) => at(value, ...paths)); }
  next(): IteratorResult<unknown> {
    const value = this.value();
    if (value == null || typeof (value as Iterable<unknown>)[Symbol.iterator] !== "function") return { done: true, value: undefined };
    const items = Array.from(value as Iterable<unknown>);
    if (this.iteratorIndex >= items.length) return { done: true, value: undefined };
    return { done: false, value: items[this.iteratorIndex++] };
  }
  [Symbol.iterator](): Iterator<unknown> {
    const value = this.value();
    if (value != null && typeof (value as Iterable<unknown>)[Symbol.iterator] === "function") return (value as Iterable<unknown>)[Symbol.iterator]();
    return [][Symbol.iterator]();
  }

  addAction(action: PipelineAction): LodashWrapper { return new LodashWrapper(this.wrapped, this.explicit, [...this.actions, action]); }
  isExplicit(): boolean { return this.explicit; }
}

export interface ChainWrapper<T = unknown> extends LodashWrapper {
  value(): T;
  chain(): ChainWrapper<T>;
  tap(interceptor: (value: T) => unknown): ChainWrapper<T>;
  thru<R>(interceptor: (value: T) => R): ChainWrapper<R>;
  commit(): ChainWrapper<T>;
  plant<R>(value: R): ChainWrapper<R>;
  reverse(): ChainWrapper<T>;
  at(...paths: (PropertyPath | readonly PropertyPath[])[]): ChainWrapper<unknown[]>;
  map(): ChainWrapper<ChainItem<T>[]>;
  map<R>(callback: (value: ChainItem<T>, index: number) => R): ChainWrapper<R[]>;
  map(spec: IterateeShorthand): ChainWrapper<unknown[]>;
  filter(predicate?: ((value: ChainItem<T>, index: number) => unknown) | IterateeShorthand): ChainWrapper<ChainItem<T>[]>;
  take(count?: number): ChainWrapper<ChainItem<T>[]>;
  drop(count?: number): ChainWrapper<ChainItem<T>[]>;
  takeRight(count?: number): ChainWrapper<ChainItem<T>[]>;
  dropRight(count?: number): ChainWrapper<ChainItem<T>[]>;
  find(predicate?: ((value: ChainItem<T>, index: number) => unknown) | IterateeShorthand): ChainWrapper<ChainItem<T> | undefined>;
}

export function chain<T>(value: T): ChainWrapper<T> { return new LodashWrapper(value, true) as ChainWrapper<T>; }
export function wrapperLodash<T>(value: T | LodashWrapper): ChainWrapper<T> { return (value instanceof LodashWrapper ? value : new LodashWrapper(value)) as ChainWrapper<T>; }

export function tap<T>(value: T, interceptor: (value: T) => unknown): T { interceptor(value); return value; }
export function thru<T, R>(value: T, interceptor: (value: T) => R): R { return interceptor(value); }
export function commit(wrapper: LodashWrapper): LodashWrapper { return wrapper.commit(); }
export function plant(wrapper: LodashWrapper, value: unknown): LodashWrapper { return wrapper.plant(value); }
export function next(wrapper: LodashWrapper): IteratorResult<unknown> { return wrapper.next(); }
export function toIterator(value: unknown): Iterator<unknown> {
  return value != null && typeof (value as Iterable<unknown>)[Symbol.iterator] === "function"
    ? (value as Iterable<unknown>)[Symbol.iterator]()
    : [][Symbol.iterator]();
}
export function toJSON(wrapper: LodashWrapper): unknown { return wrapper.toJSON(); }
export function value(wrapper: LodashWrapper): unknown { return wrapper.value(); }
export function valueOf(wrapper: LodashWrapper): unknown { return wrapper.valueOf(); }

export function wrapperAt(wrapper: LodashWrapper, ...paths: (PropertyPath | readonly PropertyPath[])[]): LodashWrapper { return wrapper.at(...paths); }
export function wrapperChain(wrapper: LodashWrapper): LodashWrapper { return wrapper.chain(); }
export function wrapperCommit(wrapper: LodashWrapper): LodashWrapper { return wrapper.commit(); }
export function wrapperNext(wrapper: LodashWrapper): IteratorResult<unknown> { return wrapper.next(); }
export function wrapperPlant(wrapper: LodashWrapper, value: unknown): LodashWrapper { return wrapper.plant(value); }
export function wrapperReverse(wrapper: LodashWrapper): LodashWrapper { return wrapper.reverse(); }
export function wrapperToIterator(wrapper: LodashWrapper): Iterator<unknown> { return wrapper[Symbol.iterator](); }
export function wrapperValue(wrapper: LodashWrapper): unknown { return wrapper.value(); }

const nonChainable = new Set([
  "add", "after", "ary", "before", "camelCase", "capitalize", "ceil", "clamp", "clone", "cloneDeep", "debounce",
  "divide", "eq", "every", "find", "findIndex", "findKey", "findLast", "findLastIndex", "findLastKey", "first",
  "floor", "get", "gt", "gte", "has", "hasIn", "head", "identity", "includes", "indexOf", "inRange", "isArguments",
  "isArray", "isArrayBuffer", "isArrayLike", "isArrayLikeObject", "isBoolean", "isBuffer", "isDate", "isElement", "isEmpty",
  "isEqual", "isError", "isFinite", "isFunction", "isInteger", "isLength", "isMap", "isMatch", "isNaN", "isNative",
  "isNil", "isNull", "isNumber", "isObject", "isObjectLike", "isPlainObject", "isRegExp", "isSafeInteger", "isSet",
  "isString", "isSymbol", "isTypedArray", "isUndefined", "isWeakMap", "isWeakSet", "join", "last", "lastIndexOf", "lt",
  "lte", "mean", "memoize", "multiply", "nth", "now", "pad", "parseInt", "random", "reduce", "reduceRight", "round",
  "sample", "some", "sum", "toNumber", "toString", "uniqueId"
]);

export function installWrapperMethods(methods: Record<string, unknown>): void {
  for (const [name, method] of Object.entries(methods)) {
    if (typeof method !== "function" || name in LodashWrapper.prototype || name === "constructor") continue;
    Object.defineProperty(LodashWrapper.prototype, name, {
      configurable: true,
      value: function (this: LodashWrapper, ...args: unknown[]) {
        const run: Action = (current) => (method as (value: unknown, ...args: unknown[]) => unknown)(current, ...args);
        let action: PipelineAction = run;
        if (name === "map" || name === "filter") {
          const spec = args[0] as IterateeSpec | undefined;
          if (typeof spec !== "function" || spec.length < 3) {
            const callback = iteratee(spec) as (value: unknown, ...callbackArgs: unknown[]) => unknown;
            action = {
              kind: name,
              callback: (value, index, collection) => callback(value, index, collection),
              run
            };
          }
        } else if (name === "take" || name === "drop") {
          action = { kind: name, count: args[0] === undefined ? 1 : Math.max(0, Math.floor(Number(args[0]) || 0)), run };
        }
        const wrapped = this.addAction(action);
        return !this.isExplicit() && nonChainable.has(name) ? wrapped.value() : wrapped;
      }
    });
  }
}