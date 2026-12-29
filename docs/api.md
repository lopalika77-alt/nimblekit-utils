# API Reference

NimbleKit provides the Lodash 4.17.21 named API surface plus NimbleKit-specific async and immutable helpers. Named exports and the default callable namespace are available from the package root. Category subpaths expose the same functions grouped by domain; see the import table in the [README](../README.md).

## Categories

| Category | Main responsibilities | Representative helpers |
| --- | --- | --- |
| `array` | Split, flatten, select, compare, combine, and mutate arrays | `chunk`, `flattenDeep`, `differenceBy`, `uniq`, `zip`, `pull`, `remove` |
| `collection` | Traverse arrays, strings, and object values | `map`, `filter`, `reduce`, `find`, `forEachRight`, `invokeMap` |
| `collection` / math | Group, order, sample, and aggregate values | `groupBy`, `keyBy`, `orderBy`, `sampleSize`, `sumBy`, `meanBy` |
| `object` | Read, write, select, transform, merge, and clone objects | `get`, `set`, `has`, `pick`, `omit`, `merge`, `defaultsDeep` |
| `string` | Convert case, normalize, pad, escape, and split text | `camelCase`, `deburr`, `escape`, `padStart`, `truncate`, `words` |
| `number` | Bounds, ranges, rounding, random values, and aggregates | `clamp`, `inRange`, `random`, `round`, `sumBy`, `meanBy` |
| `function` | Compose, wrap, delay, memoize, and control calls | `flow`, `curry`, `debounce`, `once`, `memoize`, `throttle` |
| `lang` | Inspect value kinds, compare, match, and clone | `isArrayLike`, `isEqual`, `isMatch`, `cloneDeep`, `toNumber` |
| `sequence` | Create explicit/lazy wrapper chains | `chain`, `tap`, `thru`, `commit`, `plant` |
| `utility` | Iteratees and template compilation | `identity`, `iteratee`, `template` |
| `async` | Promise-based mapping and retry | `mapAsync`, `mapAsyncLimit`, `retry` |

The ESM entry points are `nimblekit-utils/<category>` and the same paths work through CommonJS `require`. Type declarations are shipped for the root and every category entry point.

## Iteratee shorthands

Collection helpers accept a callback, a property path, a `[path, expectedValue]` pair, or an object matcher where supported:

```ts
import { filter, map } from "nimblekit-utils/collection";

const people = [
  { name: "Ada", active: true },
  { name: "Lin", active: false }
];

map(people, "name");
filter(people, { active: true });
filter(people, ["name", "Ada"]);
```

TypeScript chain methods preserve item and callback result types for common array pipelines:

```ts
import { chain } from "nimblekit-utils";

const people = [
  { name: "Ada", active: true },
  { name: "Lin", active: false }
];
const names: string[] = chain(people)
  .filter((person) => person.active)
  .map((person) => person.name)
  .value();
```

Array chain operations `map`, `filter`, `take`, and `drop` are fused when their callback semantics allow it. A callback that declares the full collection parameter uses the ordinary sequential path, preserving its collection argument.

## Object paths and mutation

`get`, `has`, `set`, `unset`, and related methods accept dotted paths, bracketed paths, or segment arrays. Mutating path writers (`set`, `update`, `merge`, and related helpers) refuse unsafe deep path segments `__proto__`, `prototype`, and `constructor`; a rejected write leaves the target unchanged. Flat object writers preserve an own `__proto__` data property without changing an object's actual prototype.

Immutable alternatives are available as NimbleKit extensions:

```ts
import { setIn, unsetIn } from "nimblekit-utils/object";

const next = setIn(state, "profile.name", "Lin");
const withoutName = unsetIn(next, "profile.name");
```

They return new containers along the changed path and reuse unchanged branches. Unsafe path segments are rejected with the original input returned.

## Async extensions

`mapAsync` accepts an optional `{ concurrency, signal }` configuration; `mapAsyncLimit` takes the concurrency limit as its third argument and optional `{ signal }` fourth. Results retain input order even when work completes in a different order. A concurrency limit below one is rejected.

`retry(operation, options)` invokes the operation with a one-based attempt number. `retries` counts retries after the first attempt; `delay`, `factor`, and `maxDelay` configure exponential delay. An optional `AbortSignal` can cancel before attempts or during a wait.

These async helpers are NimbleKit additions and are not part of Lodash's API.

## Template security

`template(source)` compiles template text into a function using dynamic code generation. **Never compile or execute templates from untrusted input.** Template source must be treated as executable code; this utility is not a sandbox.

## Compatibility and side effects

Compatibility tests compare ordinary inputs, boundary inputs, shorthand iteratees, and mutation side effects against the Lodash development dependency. Some Lodash edge cases and host-specific behaviors may still differ. Mutating helpers intentionally mutate their documented target/array; methods such as `setIn` and `unsetIn` are explicitly non-mutating.