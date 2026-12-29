import lodash, {
  chain,
  flow,
  flowRight,
  get,
  groupBy,
  mapAsyncLimit,
  setIn,
  uniq,
  wrap,
  type ChainWrapper
} from "nimblekit-utils";
import { chunk } from "nimblekit-utils/array";
import { retry } from "nimblekit-utils/async";
import { groupBy as groupByFromCollection } from "nimblekit-utils/collection";

const unique: number[] = uniq([1, 1, 2, 3]);
const personName = get({ user: { name: "Ada" } }, "user.name");
const grouped: Record<string, number[]> = groupBy([1, 2, 3, 4], (value) => value % 2);
const result: number[] = chain([1, 2, 3, 4]).filter((value) => value > 1).map((value) => value * 2).value();
const defaultChunk: number[][] = lodash.chunk([1, 2, 3, 4], 2);
const defaultChain: number[] = lodash.chain([1, 2, 3]).map((value) => value * 2).value();
const groupedFromSubpath: Record<string, number[]> = groupByFromCollection([1, 2, 3], (value) => value % 2);
const composed: number = flow((text: string) => text.length, (length) => length + 1)("nimble");
const composedRight: string = flowRight((length: number) => String(length), (text: string) => text.length)("nimble");
const wrapped: number = wrap("nimble", (value, increment: number) => value.length + increment)(2);

const scores: number[] = chain([{ score: 2 }, { score: 5 }])
  .filter((record) => record.score > 2)
  .map((record) => record.score * 2)
  .take(1)
  .value();
const named: { name: string; enabled: boolean }[] = chain([
  { name: "Ada", enabled: true },
  { name: "Lin", enabled: false }
]).filter({ enabled: true }).value();
const shorthandValues: unknown[] = chain([{ name: "Ada" }]).map("name").value();
const explicit: ChainWrapper<number[]> = chain([1, 2, 3]).map((value) => value * 2);
const directValue: number = lodash([1, 2]).map((value) => value + 1).value()[0]!;
const pathValue: string = get({ user: { name: "Ada" } }, "user.name") as string;
const immutable: { profile: { name: string } } = setIn({ profile: { name: "Ada" } }, "profile.name", "Lin");
const blocks: number[][] = chunk([1, 2, 3, 4], 2);
const mapped: Promise<number[]> = mapAsyncLimit([1, 2], async (value) => value * 2, 2);
const retried: Promise<string> = retry(async () => "ready", { retries: 1 });

void [unique, personName, grouped, result, defaultChunk, defaultChain, groupedFromSubpath, composed, composedRight, wrapped, scores, named, shorthandValues, explicit, directValue, pathValue, immutable, blocks, mapped, retried];