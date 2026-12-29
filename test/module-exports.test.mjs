import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);

test("package root and category subpaths resolve in both module systems", async () => {
  const esmArray = await import("nimblekit-utils/array");
  const cjs = require("nimblekit-utils");
  const cjsArray = require("nimblekit-utils/array");

  assert.equal(typeof cjs, "function");
  assert.deepEqual(cjs.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.deepEqual(esmArray.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.deepEqual(cjsArray.chunk([1, 2, 3], 2), [[1, 2], [3]]);
});