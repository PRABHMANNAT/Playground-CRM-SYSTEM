/** Decode the available prefix of a JSON string without exposing partial escapes. */
export function jsonStringPrefix(source: string, key: string): string {
  const match = new RegExp(`"${key}"\\s*:\\s*"`).exec(source);
  if (!match) return "";
  let result = "";
  for (let i = match.index + match[0].length; i < source.length; i++) {
    const c = source[i];
    if (c === '"') break;
    if (c !== "\\") { result += c; continue; }
    const escape = source[++i]; if (escape === undefined) break;
    if (escape === "u") {
      const hex = source.slice(i + 1, i + 5); if (hex.length !== 4 || !/^[\da-f]{4}$/i.test(hex)) break;
      result += String.fromCharCode(parseInt(hex, 16)); i += 4;
    } else {
      const escapes: Record<string, string> = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", '"': '"', "\\": "\\", "/": "/" };
      if (!(escape in escapes)) break; result += escapes[escape];
    }
  }
  // Hold a trailing high surrogate until its matching low surrogate arrives.
  return /[\uD800-\uDBFF]$/.test(result) ? result.slice(0, -1) : result;
}
