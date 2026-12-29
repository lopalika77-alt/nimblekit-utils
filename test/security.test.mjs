import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assign, assignIn, assignInWith, assignWith, clone, cloneDeep, cloneDeepWith, create, defaults, defaultsDeep,
  fromPairs, groupBy, invert, invertBy, keyBy, mapKeys, mapValues, merge, mergeWith, omit, pick, set, setWith,
  update, updateWith, zipObject, zipObjectDeep
} from "../dist/index.js";

const attack = JSON.parse('{"__proto__":{"polluted":true}}');

test("object writers reject prototype-polluting keys", () => {
  const ownProto = {};
  Object.defineProperty(ownProto, "__proto__", { configurable: true, enumerable: true, value: { polluted: true } });
  const writers = [
    () => assign({}, attack),
    () => assignIn({}, attack),
    () => assignWith({}, attack, () => undefined),
    () => assignInWith({}, attack, () => undefined),
    () => defaults({}, attack),
    () => defaultsDeep({}, ownProto),
    () => fromPairs([["__proto__", { polluted: true }]]),
    () => zipObject(["__proto__"], [{ polluted: true }]),
    () => zipObjectDeep(["__proto__.polluted"], [true]),
    () => mapKeys({ value: 1 }, () => "__proto__"),
    () => mapValues(ownProto, (value) => value),
    () => create(Object.prototype, ownProto),
    () => clone(ownProto),
    () => cloneDeep(ownProto),
    () => cloneDeepWith(ownProto),
    () => merge({}, ownProto),
    () => mergeWith({}, ownProto),
    () => pick(ownProto, ["__proto__"]),
    () => omit(ownProto, []),
    () => invert({ key: "__proto__" }),
    () => invertBy({ key: "__proto__" }),
    () => keyBy([{ key: "__proto__" }], "key"),
    () => groupBy(["value"], () => "__proto__")
  ];
  for (const write of writers) {
    const result = write();
    assert.equal(Object.getPrototypeOf(result), Object.prototype);
    assert.equal(Object.prototype.polluted, undefined);
  }
});

test("deep setters reject constructor prototype traversal without invoking customizers", () => {
  const object = {};
  let customizerCalls = 0;
  let updaterCalls = 0;
  set(object, "constructor.prototype.polluted", true);
  setWith(object, "constructor.prototype.polluted", true, () => { customizerCalls += 1; return {}; });
  update(object, "constructor.prototype.polluted", () => { updaterCalls += 1; return true; });
  updateWith(object, "constructor.prototype.polluted", () => { updaterCalls += 1; return true; }, () => { customizerCalls += 1; return {}; });
  assert.equal(Object.prototype.polluted, undefined);
  assert.equal(customizerCalls, 0);
  assert.equal(updaterCalls, 0);
  assert.deepEqual(object, {});
});