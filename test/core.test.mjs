import assert from "node:assert/strict";
import { test } from "node:test";
import {
  camelCase,
  chain,
  chunk,
  clamp,
  cloneDeep,
  compact,
  debounce,
  difference,
  flattenDeep,
  get,
  groupBy,
  has,
  inRange,
  kebabCase,
  memoize,
  once,
  partition,
  pick,
  random,
  set,
  sortBy,
  take,
  truncate,
  uniq
} from "../dist/index.js";

test("array helpers handle empty values and stable grouping", () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunk([1, 2], 0), []);
  assert.deepEqual(compact([0, 1, false, 2, "", 3, null]), [1, 2, 3]);
  assert.deepEqual(flattenDeep([1, [2, [3]]]), [1, 2, 3]);
  assert.deepEqual(uniq([1, 1, Number.NaN, Number.NaN]), [1, Number.NaN]);
  assert.deepEqual(difference([1, 2, 3], [2], [3]), [1]);
  assert.deepEqual(take([1, 2, 3], -1), []);
  assert.deepEqual(partition([1, 2, 3, 4], (value) => value % 2 === 0), [[2, 4], [1, 3]]);
  assert.deepEqual({ ...groupBy([1, 2, 3, 4], (value) => value % 2) }, { "0": [2, 4], "1": [1, 3] });
  assert.deepEqual(sortBy([{ n: 2 }, { n: 1 }, { n: 1 }], (item) => item.n), [{ n: 1 }, { n: 1 }, { n: 2 }]);
});

test("array chains create a new chain and evaluate in order", () => {
  const source = [1, 2, 3, 4];
  assert.deepEqual(chain(source).filter((value) => value > 1).map((value) => value * 2).take(2).value(), [4, 6]);
  assert.deepEqual(source, [1, 2, 3, 4]);
});

test("object helpers support paths, deep cloning and safe assignment", () => {
  const record = { users: [{ name: "Ada" }] };
  assert.equal(get(record, "users[0].name"), "Ada");
  assert.equal(get(record, "users[1].name", "unknown"), "unknown");
  assert.equal(has(record, ["users", 0, "name"]), true);
  set(record, "users[0].active", true);
  assert.equal(record.users[0].active, true);
  const created = {};
  set(created, "items[0].name", "Grace");
  assert.deepEqual(created, { items: [{ name: "Grace" }] });
  const unsafeTarget = {};
  assert.equal(set(unsafeTarget, "__proto__.polluted", true), unsafeTarget);
  assert.equal(Object.prototype.polluted, undefined);
  assert.deepEqual(pick(record.users[0], ["name"]), { name: "Ada" });

  const date = new Date(0);
  const cyclic = { date, sameDate: date, nested: { value: 1 } };
  cyclic.self = cyclic;
  const copy = cloneDeep(cyclic);
  assert.notEqual(copy, cyclic);
  assert.notEqual(copy.nested, cyclic.nested);
  assert.equal(copy.date.getTime(), 0);
  assert.equal(copy.date, copy.sameDate);
  assert.equal(copy.self, copy);
});

test("string and number helpers cover common conversions and bounds", () => {
  assert.equal(camelCase("Foo BAR-baz"), "fooBarBaz");
  assert.equal(kebabCase("XMLHttpRequest"), "xml-http-request");
  assert.equal(truncate("A long sentence", { length: 10 }), "A long ...");
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(5, 10, 0), 5);
  assert.equal(inRange(3, 2, 5), true);
  assert.equal(inRange(5, 2, 5), false);
  assert.equal(random(4, 4), 4);
});

test("function helpers memoize, run once, and debounce", async () => {
  let calls = 0;
  const initializedOnce = once((value) => ++calls + value);
  assert.equal(initializedOnce(1), 2);
  assert.equal(initializedOnce(10), 2);

  const cached = memoize((value) => {
    calls += 1;
    return value * 2;
  });
  assert.equal(cached(5), 10);
  assert.equal(cached(5), 10);
  assert.equal(calls, 2);

  const values = [];
  const delayed = debounce((value) => values.push(value), 5);
  delayed("first");
  delayed("last");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(values, ["last"]);
});