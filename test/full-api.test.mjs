import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bind, castArray, curry, defaultsDeep, differenceBy, findIndex, isArrayLike, iteratee,
  map, mergeWith, partialRight, pullAt, range, rangeRight, result, takeRightWhile, template,
  toArray, toPath, zipObjectDeep
} from "../dist/index.js";
import _ from "../dist/index.js";

test("new array helpers cover shorthand predicates, mutation, and iteratee criteria", () => {
  assert.deepEqual(differenceBy([{ n: 1 }, { n: 2 }], [{ n: 2 }], "n"), [{ n: 1 }]);
  assert.deepEqual(differenceBy([1, 2, 3], [2]), [1, 3]);
  assert.equal(findIndex([{ active: false }, { active: true }], "active"), 1);
  assert.deepEqual(takeRightWhile([1, 2, 3, 4], (value) => value > 2), [3, 4]);
  const values = ["a", "b", "c", "d"];
  assert.deepEqual(pullAt(values, 1, 3), ["b", "d"]);
  assert.deepEqual(values, ["a", "c"]);
});

test("object helpers support deep defaults, safe nested paths, and custom merging", () => {
  const target = { settings: { enabled: true }, items: [1] };
  defaultsDeep(target, { settings: { enabled: false, retries: 3 }, items: [2, 3] });
  assert.deepEqual(target, { settings: { enabled: true, retries: 3 }, items: [1, 3] });
  assert.deepEqual(zipObjectDeep(["users[0].name", "users[1].name"], ["Ada", "Grace"]), {
    users: [{ name: "Ada" }, { name: "Grace" }]
  });
  assert.equal(result({ config: { get value() { return () => 9; } } }, "config.value"), 9);
  assert.deepEqual(toPath("users[0].name"), ["users", 0, "name"]);
  const merged = mergeWith({ values: [1] }, { values: [2] }, (left, right) => Array.isArray(left) ? left.concat(right) : undefined);
  assert.deepEqual(merged, { values: [1, 2] });
});

test("iteratee shorthands and function decorators compose expected results", () => {
  const byName = iteratee(["user.name", "Ada"]);
  assert.equal(byName({ user: { name: "Ada" } }), true);
  const add = (left, right, suffix) => `${left}${right}${suffix}`;
  assert.equal(bind(add, null, "A")("B", "!"), "AB!");
  assert.equal(partialRight(add, "!")("A", "B"), "AB!");
  assert.equal(curry((a, b, c) => a + b + c)(1)(2)(3), 6);
  assert.equal(_.curry.placeholder, _.placeholder);
  assert.equal(_.curry((a, b) => a + b)(_.curry.placeholder, 2)(3), 5);
});

test("sequence wrappers, template blocks, and utility conversions are usable", () => {
  const flow = _.chain([1, 2, 3]).map((value) => value * 2).filter((value) => value > 2);
  assert.deepEqual(flow.value(), [4, 6]);
  assert.deepEqual(flow.plant([2, 4]).value(), [4, 8]);
  assert.equal(template("<% if (ok) { %>yes<% } else { %>no<% } %>")({ ok: true }), "yes");
  assert.equal(_.template("<%- value %>")({ value: "<tag>" }), "&lt;tag&gt;");
  assert.deepEqual(range(4), [0, 1, 2, 3]);
  assert.deepEqual(rangeRight(1, 4), [3, 2, 1]);
  assert.equal(isArrayLike({ length: 3 }), true);
  assert.deepEqual(castArray(1), [1]);
  assert.deepEqual(toArray(new Map([["a", 1], ["b", 2]])), [1, 2]);
  assert.deepEqual(map([1, 2], (value) => value + 1), [2, 3]);
  assert.deepEqual(_([1, 2]).map((value) => value * 2).value(), [2, 4]);
  assert.equal(_.chain([1, 2, 3]).sum().value(), 6);
  assert.equal(_.noConflict(), _);
});