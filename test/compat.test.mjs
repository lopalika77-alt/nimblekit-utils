import assert from "node:assert/strict";
import { test } from "node:test";
import lodash from "lodash";
import * as nimble from "../dist/index.js";

function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneValue(item)]));
  }
  return value;
}

function compareBoth(operation, ...args) {
  return [nimble[operation](...cloneValue(args)), lodash[operation](...cloneValue(args))];
}

test("common collection and array operations match Lodash", () => {
  for (const [operation, args] of [
    ["flattenDepth", [[1, [2, [3]]], 1]],
    ["differenceBy", [[{ x: 1 }, { x: 2 }], [{ x: 2 }], "x"]],
    ["orderBy", [[{ n: 1 }, { n: 3 }, { n: 2 }], ["n"], ["desc"]]],
    ["groupBy", [[6.1, 4.2, 6.3], Math.floor]],
    ["uniq", [[NaN, NaN, 0, -0, 1]]],
    ["takeRight", [[1, 2, 3], 2]]
  ]) {
    const [actual, expected] = compareBoth(operation, ...args);
    assert.deepEqual(actual, expected, operation);
  }
});

test("object, string, and numeric helpers match Lodash on ordinary and boundary inputs", () => {
  const cases = [
    ["get", [{ user: { name: "Ada" } }, "user.name", "missing"]],
    ["merge", [{ nested: { left: 1 }, items: [1] }, { nested: { right: 2 }, items: [2, 3] }]],
    ["words", ["XMLHttpRequest and café"]],
    ["truncate", ["a moderately long value", { length: 12, omission: "…" }]],
    ["clamp", [12, 0, 10]],
    ["inRange", [5, 2, 5]],
    ["toSafeInteger", [Infinity]]
  ];
  for (const [operation, args] of cases) {
    const [actual, expected] = compareBoth(operation, ...args);
    assert.deepEqual(actual, expected, operation);
  }
});

test("mutating helpers match Lodash results and side effects", () => {
  for (const operation of ["pull", "fill"]) {
    const actualInput = [1, 2, 1, 3];
    const expectedInput = [...actualInput];
    const actual = nimble[operation](actualInput, ...(operation === "pull" ? [1] : [9, 1, 3]));
    const expected = lodash[operation](expectedInput, ...(operation === "pull" ? [1] : [9, 1, 3]));
    assert.deepEqual(actual, expected, `${operation} result`);
    assert.deepEqual(actualInput, expectedInput, `${operation} input mutation`);
    assert.equal(actual, actualInput);
    assert.equal(expected, expectedInput);
  }
});

test("shorthands and lazy wrapper chains match Lodash", () => {
  const records = [{ active: true, score: 2 }, { active: false, score: 3 }, { active: true, score: 5 }];
  assert.deepEqual(nimble.map(records, "score"), lodash.map(records, "score"));
  assert.deepEqual(nimble.filter(records, { active: true }), lodash.filter(records, { active: true }));
  const actual = nimble.chain([1, 2, 3, 4, 5]).filter((value) => value % 2).map((value) => value * 10).take(2).value();
  const expected = lodash.chain([1, 2, 3, 4, 5]).filter((value) => value % 2).map((value) => value * 10).take(2).value();
  assert.deepEqual(actual, expected);
});