# NimbleKit

NimbleKit (`nimblekit-utils`) is an independently implemented TypeScript utility library inspired by Lodash. Its source contains the utility implementations; it does not wrap or re-export Lodash.

It implements the 321 named exports in the Lodash 4.17.21 API surface and adds separate async and immutable helpers. The compatibility suite compares results and mutation behavior with Lodash as a development-only dependency. Compatibility is still an ongoing goal: uncommon edge cases may differ from upstream.

Supports Node.js 18 and newer. ESM and CommonJS builds and TypeScript declarations are included.

## Install

```sh
npm install nimblekit-utils
```

## Use

```ts
import { chain, get, groupBy, uniq } from "nimblekit-utils";

const unique = uniq([1, 1, 2, 3]);
const personName = get({ user: { name: "Ada" } }, "user.name");
const grouped = groupBy([1, 2, 3, 4], (value) => value % 2);
const result = chain([1, 2, 3, 4])
  .filter((value) => value > 1)
  .map((value) => value * 2)
  .value();
```

The default export contains the same helpers:

```ts
import _ from "nimblekit-utils";

_.chunk([1, 2, 3, 4], 2);
_.chain([1, 2, 3]).map((value) => value * 2).value();
```

CommonJS is supported as a callable namespace too:

```js
const _ = require("nimblekit-utils");

_.chunk([1, 2, 3, 4], 2);
```

## Modules

Use a category subpath to import only its public API:

| Import path | Contents |
| --- | --- |
| `nimblekit-utils/array` | Array operations, set operations, and zip helpers |
| `nimblekit-utils/collection` | Collection traversal, grouping, ordering, and aggregates |
| `nimblekit-utils/function` | Function composition, decorators, and memoization |
| `nimblekit-utils/lang` | Type checks, equality, matching, and cloning |
| `nimblekit-utils/number` | Numeric helpers and aggregate math |
| `nimblekit-utils/object` | Object access, paths, assignment, merging, and immutable helpers |
| `nimblekit-utils/sequence` | Chain wrappers and sequence operations |
| `nimblekit-utils/string` | String conversion, case, padding, and escaping |
| `nimblekit-utils/async` | Async mapping with concurrency limits and retry |
| `nimblekit-utils/utility` | Iteratee and template utilities |

```ts
import { chunk } from "nimblekit-utils/array";
import { mapAsyncLimit } from "nimblekit-utils/async";
```

## Extensions and security

`mapAsync`, `mapAsyncLimit`, and `retry` are NimbleKit extensions, not Lodash functions. `setIn` and `unsetIn` return new objects and preserve unchanged branches. Deep path writers reject `__proto__`, `prototype`, and `constructor` path segments to avoid prototype-chain mutation.

**Do not compile or evaluate untrusted template strings.** `template` uses dynamic function compilation; treat templates as executable code and only use trusted input.

See the [API reference](docs/api.md) for category details, import examples, and behavior notes.

## Development

```sh
npm install
npm test
npm pack --dry-run
```

`npm run build` emits ESM, CommonJS, and TypeScript declarations into `dist/`. `npm test` runs Lodash comparison tests, security regressions, module-resolution checks, runtime tests, and TypeScript usage examples. The NimbleKit API Checker workflow runs on Node.js 18, 20, and 22.