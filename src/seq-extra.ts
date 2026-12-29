import { at } from "./array-extra.js";
import type { PropertyPath } from "./object.js";

type Action = (value: unknown) => unknown;

export class LodashWrapper implements Iterable<unknown> {
  private readonly wrapped: unknown;
  private readonly actions: readonly Action[];
  private readonly explicit: boolean;
  private iteratorIndex = 0;

  constructor(value: unknown, explicit = false, actions: readonly Action[] = []) {
    this.wrapped = value;
    this.explicit = explicit;
    this.actions = actions;
  }

  value(): unknown { return this.actions.reduce((value, action) => action(value), this.wrapped); }
  valueOf(): unknown { return this.value(); }
  toJSON(): unknown { return this.value(); }
  toString(): string { return String(this.value()); }
  chain(): LodashWrapper { return new LodashWrapper(this.wrapped, true, this.actions); }
  tap(interceptor: (value: unknown) => unknown): LodashWrapper { return this.addAction((value) => { interceptor(value); return value; }); }
  thru(interceptor: (value: unknown) => unknown): LodashWrapper { return this.addAction(interceptor); }
  commit(): LodashWrapper { return new LodashWrapper(this.value(), this.explicit); }
  plant(value: unknown): LodashWrapper { return new LodashWrapper(value, this.explicit, this.actions); }
  reverse(): LodashWrapper { return this.thru((value) => Array.isArray(value) ? value.reverse() : value); }
  at(...paths: (PropertyPath | readonly PropertyPath[])[]): LodashWrapper { return this.thru((value) => at(value as any, ...paths)); }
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

  addAction(action: Action): LodashWrapper { return new LodashWrapper(this.wrapped, this.explicit, [...this.actions, action]); }
  isExplicit(): boolean { return this.explicit; }
}

export interface ChainWrapper<T = unknown> extends LodashWrapper {
  value(): T;
}

export function chain<T>(value: T): ChainWrapper<T> { return new LodashWrapper(value, true) as ChainWrapper<T>; }
export function wrapperLodash<T>(value: T | LodashWrapper): LodashWrapper { return value instanceof LodashWrapper ? value : new LodashWrapper(value); }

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
        const wrapped = this.addAction((current) => method(current, ...args));
        return !this.isExplicit() && nonChainable.has(name) ? wrapped.value() : wrapped;
      }
    });
  }
}