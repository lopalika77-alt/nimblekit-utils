import assert from "node:assert/strict";
import { test } from "node:test";
import { mapAsyncLimit, retry, setIn, unsetIn } from "../dist/index.js";

test("async mapping preserves order and respects its concurrency limit", async () => {
  let active = 0;
  let maximum = 0;
  const result = await mapAsyncLimit([3, 1, 2, 4], async (value) => {
    active += 1;
    maximum = Math.max(maximum, active);
    await new Promise((resolve) => setTimeout(resolve, 3));
    active -= 1;
    return value * 2;
  }, 2);
  assert.deepEqual(result, [6, 2, 4, 8]);
  assert.equal(maximum, 2);
  await assert.rejects(mapAsyncLimit([1], async (value) => value, 0), RangeError);
});

test("retry uses a bounded number of attempts and returns the first successful result", async () => {
  let attempts = 0;
  const result = await retry(() => {
    attempts += 1;
    if (attempts < 3) throw new Error("transient");
    return "done";
  }, { retries: 2 });
  assert.equal(result, "done");
  assert.equal(attempts, 3);
  await assert.rejects(retry(() => { throw new Error("permanent"); }, { retries: 0 }), /permanent/);
});

test("immutable path helpers copy only changed branches and reject unsafe paths", () => {
  const source = { profile: { name: "Ada" }, settings: { theme: "dark" } };
  const changed = setIn(source, "profile.name", "Lin");
  assert.deepEqual(changed, { profile: { name: "Lin" }, settings: { theme: "dark" } });
  assert.equal(source.profile.name, "Ada");
  assert.notEqual(changed, source);
  assert.notEqual(changed.profile, source.profile);
  assert.equal(changed.settings, source.settings);
  const removed = unsetIn(changed, "profile.name");
  assert.deepEqual(removed, { profile: {}, settings: { theme: "dark" } });
  assert.deepEqual(setIn(source, "constructor.prototype.polluted", true), source);
  assert.equal(Object.prototype.polluted, undefined);
});