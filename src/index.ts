import * as arrays from "./array.js";
import * as collections from "./collection.js";
import * as functions from "./function.js";
import * as language from "./lang.js";
import * as numbers from "./number.js";
import * as objects from "./object.js";
import * as strings from "./string.js";
import * as arrayExtras from "./array-extra.js";
import * as asyncUtilities from "./async.js";
import * as collectionExtras from "./collection-extra.js";
import * as functionExtras from "./function-extra.js";
import * as languageExtras from "./lang-extra.js";
import * as mathExtras from "./math-extra.js";
import * as objectExtras from "./object-extra.js";
import * as sequenceExtras from "./seq-extra.js";
import * as utilityExtras from "./util-extra.js";
import * as stringExtras from "./string-extra.js";
import { LodashWrapper, installWrapperMethods, wrapperLodash } from "./seq-extra.js";

export * from "./array.js";
export * from "./array-extra.js";
export * from "./async.js";
export * from "./collection.js";
export * from "./collection-extra.js";
export * from "./function.js";
export * from "./function-extra.js";
export * from "./lang.js";
export * from "./lang-extra.js";
export * from "./math-extra.js";
export * from "./number.js";
export * from "./object.js";
export * from "./object-extra.js";
export * from "./seq-extra.js";
export * from "./string.js";
export * from "./string-extra.js";
export * from "./util-extra.js";

const utilities = {
  ...arrays,
  ...arrayExtras,
  ...asyncUtilities,
  ...collections,
  ...collectionExtras,
  ...functions,
  ...functionExtras,
  ...language,
  ...languageExtras,
  ...mathExtras,
  ...numbers,
  ...objects,
  ...objectExtras,
  ...sequenceExtras,
  ...strings,
  ...stringExtras,
  ...utilityExtras
};

installWrapperMethods(utilities as unknown as Record<string, unknown>);

const lodashFactory = <T>(value: T) => wrapperLodash(value);
const lodashNamespace = Object.assign(lodashFactory, utilities, { lodash: lodashFactory });

export const lodash = lodashNamespace;
export default lodash;