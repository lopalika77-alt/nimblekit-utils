import { writeFileSync } from "node:fs";

writeFileSync("dist/cjs/package.json", JSON.stringify({ type: "commonjs" }, null, 2) + "\n");
writeFileSync(
  "dist/cjs/index.cjs",
  [
    'const runtime = require("./runtime/index.js");',
    "const api = runtime.default;",
    "module.exports = Object.assign(api, runtime, { default: api });",
    ""
  ].join("\n")
);