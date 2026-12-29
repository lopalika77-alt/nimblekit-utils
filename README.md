# NimbleKit

NimbleKit (`nimblekit-utils`) is an independently implemented TypeScript utility library inspired by Lodash. Its source contains the utility implementations; it does not wrap or re-export Lodash.

The library implements the 321 named exports in the Lodash 4.17.21 API surface across arrays, collections, objects, strings, numbers, language utilities, functions, and lazy sequences. Its goal is API compatibility; behavior can still differ from upstream in less common edge cases.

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

## API

The public API includes the full named function surface and default callable namespace from Lodash 4.17.21. Browse `src/` or the generated declarations for the implementations and TypeScript signatures; the API test checks all 321 upstream export names.

## Development

```sh
npm install
npm test
npm pack --dry-run
```

`npm run build` emits JavaScript modules and TypeScript declarations into `dist/`. The NimbleKit API Checker workflow verifies the supported API and tests on pushes and pull requests.