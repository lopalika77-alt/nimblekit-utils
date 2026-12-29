export function deburr(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[Ææ]/g, (character) => character === "Æ" ? "Ae" : "ae")
    .replace(/[Œœ]/g, (character) => character === "Œ" ? "Oe" : "oe")
    .replace(/[ß]/g, "ss")
    .replace(/[Ðð]/g, (character) => character === "Ð" ? "D" : "d")
    .replace(/[Þþ]/g, (character) => character === "Þ" ? "Th" : "th")
    .replace(/[Łł]/g, (character) => character === "Ł" ? "L" : "l");
}

export function escape(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]!);
}

export function escapeRegExp(value: string): string {
  return value.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
}

export function unescape(value: string): string {
  const entities: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&#x27;": "'" };
  return value.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (entity) => entities[entity]!);
}

export function padEnd(value: string, length: number, chars = " "): string {
  return value.padEnd(Math.max(0, Math.floor(length)), chars);
}

export function padStart(value: string, length: number, chars = " "): string {
  return value.padStart(Math.max(0, Math.floor(length)), chars);
}

export function parseInt(value: string, radix = 0): number {
  const input = value.trim();
  return Number.parseInt(input, radix || 0);
}

export function replace(value: string, pattern: string | RegExp, replacement: string | ((substring: string, ...args: unknown[]) => string)): string {
  return value.replace(pattern, replacement as string);
}

export function split(value: string, separator?: string | RegExp, limit?: number): string[] {
  if (separator === "" && limit === undefined) return [...value];
  if (separator === undefined) return limit !== undefined && limit <= 0 ? [] : [value];
  return value.split(separator, limit);
}

export function toLower(value: string): string { return value.toLowerCase(); }
export function toUpper(value: string): string { return value.toUpperCase(); }