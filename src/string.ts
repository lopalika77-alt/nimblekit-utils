export function words(value: string): string[] {
  const separated = value
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
  return separated.match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function camelCase(value: string): string {
  return words(value)
    .map((word, index) => index === 0 ? word.toLowerCase() : word[0]!.toUpperCase() + word.slice(1).toLowerCase())
    .join("");
}

export function kebabCase(value: string): string {
  return words(value).map((word) => word.toLowerCase()).join("-");
}

export function capitalize(value: string): string {
  if (value.length === 0) return "";
  return value[0]!.toUpperCase() + value.slice(1).toLowerCase();
}

export interface TruncateOptions {
  length?: number;
  omission?: string;
  separator?: string | RegExp;
}

export function truncate(value: string, options: number | TruncateOptions = 30, omission = "..."): string {
  const settings = typeof options === "number" ? { length: options, omission } : options;
  const limit = Math.max(0, Math.floor(settings.length ?? 30));
  const marker = settings.omission ?? "...";
  if (value.length <= limit) return value;
  if (limit <= marker.length) return marker.slice(0, limit);
  let end = limit - marker.length;
  let truncated = value.slice(0, end);
  const separator = settings.separator;
  if (separator instanceof RegExp) {
    const match = truncated.match(separator);
    if (match?.index !== undefined) truncated = truncated.slice(0, match.index);
  } else if (separator) {
    const separatorIndex = truncated.lastIndexOf(separator);
    if (separatorIndex >= 0) truncated = truncated.slice(0, separatorIndex);
  }
  return (typeof options === "number" ? truncated.trimEnd() : truncated) + marker;
}

export function pad(value: string, length: number, chars = " "): string {
  const targetLength = Math.floor(length);
  if (targetLength <= value.length || chars.length === 0) return value;
  const padding = targetLength - value.length;
  const leftLength = Math.floor(padding / 2);
  const rightLength = padding - leftLength;
  const repeatToLength = (size: number) => chars.repeat(Math.ceil(size / chars.length)).slice(0, size);
  return repeatToLength(leftLength) + value + repeatToLength(rightLength);
}

export function lowerCase(value: string): string { return words(value).map((word) => word.toLowerCase()).join(" "); }
export function upperCase(value: string): string { return words(value).map((word) => word.toUpperCase()).join(" "); }
export function snakeCase(value: string): string { return words(value).map((word) => word.toLowerCase()).join("_"); }
export function startCase(value: string): string { return words(value).map((word) => capitalize(word)).join(" "); }
export function upperFirst(value: string): string { return value.length === 0 ? "" : value[0]!.toUpperCase() + value.slice(1); }
export function lowerFirst(value: string): string { return value.length === 0 ? "" : value[0]!.toLowerCase() + value.slice(1); }
export function lower(value: string): string { return value.toLowerCase(); }
export function upper(value: string): string { return value.toUpperCase(); }
export function trim(value: string, chars?: string): string { return trimChars(value, chars, true, true); }
export function trimStart(value: string, chars?: string): string { return trimChars(value, chars, true, false); }
export function trimEnd(value: string, chars?: string): string { return trimChars(value, chars, false, true); }
export function repeat(value: string, count = 1): string { return value.repeat(Math.max(0, Math.floor(count))); }
export function startsWith(value: string, target: string, position = 0): boolean { return value.startsWith(target, position); }
export function endsWith(value: string, target: string, position = value.length): boolean { return value.slice(0, position).endsWith(target); }

function trimChars(value: string, chars: string | undefined, fromStart: boolean, fromEnd: boolean): string {
  if (chars === undefined) return value.trim();
  if (chars === "") return value;
  const characters = new Set([...chars]);
  let start = 0;
  let end = value.length;
  if (fromStart) while (start < end && characters.has(value[start]!)) start += 1;
  if (fromEnd) while (end > start && characters.has(value[end - 1]!)) end -= 1;
  return value.slice(start, end);
}