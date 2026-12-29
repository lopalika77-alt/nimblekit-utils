import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countBy,
  chain,
  dropRight,
  find,
  flattenDepth,
  isEmpty,
  isEqual,
  map,
  merge,
  orderBy,
  reduceRight,
  set,
  takeRight,
  trim,
  unset,
  uniqBy
} from "../dist/index.js";

test("collection helpers support callbacks, property paths, and stable ordering", () => {
  const people = [{ name: "Ada", score: 2 }, { name: "Lin", score: 1 }, { name: "Grace", score: 2 }];
  assert.deepEqual(map(people, "name"), ["Ada", "Lin", "Grace"]);
  assert.deepEqual(find(people, { score: 2 }), people[0]);
  assert.deepEqual(orderBy(people, ["score", "name"], ["asc", "desc"]), [people[1], people[2], people[0]]);
  assert.deepEqual({ ...countBy([1, 2, 3, 4], (value) => value % 2) }, { "0": 2, "1": 2 });
  assert.equal(reduceRight(["a", "b", "c"], (result, value) => result + value, ""), "cba");
  assert.deepEqual(uniqBy(people, (person) => person.score), [people[0], people[1]]);
});

test("array and object helpers preserve input and protect unsafe paths", () => {
  assert.deepEqual(flattenDepth([1, [2, [3]]], 1), [1, 2, [3]]);
  assert.deepEqual(takeRight([1, 2, 3], 0), []);
  assert.deepEqual(dropRight([1, 2, 3], 1), [1, 2]);
  const source = { nested: { first: 1 }, list: [1] };
  assert.deepEqual(merge(source, { nested: { second: 2 }, list: [2, 3] }), { nested: { first: 1, second: 2 }, list: [2, 3] });
  assert.equal(unset(source, "nested.first"), true);
  assert.equal(set(source, "__proto__.polluted", true), source);
  assert.equal(Object.prototype.polluted, undefined);
});

test("language and string utilities handle structural values and custom trim characters", () => {
  const left = { a: [1, { b: new Set([2, 3]) }] };
  const right = { a: [1, { b: new Set([2, 3]) }] };
  assert.equal(isEqual(left, right), true);
  assert.equal(isEmpty(new Map()), true);
  const hidden = Object.defineProperty({}, "value", { value: 1 });
  assert.equal(isEmpty(hidden), true);
  assert.equal(trim("--nimble--", "-"), "nimble");
});

test("lazy chains fuse array transforms and stop after the requested items", () => {
  let mapped = 0;
  let filtered = 0;
  const result = chain(Array.from({ length: 1_000 }, (_, index) => index + 1))
    .map((value) => { mapped += 1; return value * 2; })
    .filter((value) => { filtered += 1; return value % 4 === 0; })
    .take(2)
    .value();
  assert.deepEqual(result, [4, 8]);
  assert.equal(mapped, 4);
  assert.equal(filtered, 4);

  let skippedCalls = 0;
  assert.deepEqual(chain([1, 2, 3]).map((value) => { skippedCalls += 1; return value; }).take(0).value(), []);
  assert.equal(skippedCalls, 0);
});