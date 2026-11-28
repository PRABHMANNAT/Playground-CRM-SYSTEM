/** RFC 4180 quoting, also used for tab-delimited spreadsheet clipboard data. */
export function parseDelimited(text: string, separator = ","): string[][] {
  const rows: string[][] = []; let row: string[] = []; let value = ""; let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') {
      if (quoted && source[i + 1] === '"') { value += '"'; i++; }
      else if (quoted || value === "") quoted = !quoted;
      else value += c;
    } else if (!quoted && c === separator) { row.push(value); value = ""; }
    else if (!quoted && (c === "\n" || c === "\r")) {
      if (c === "\r" && source[i + 1] === "\n") i++;
      row.push(value); rows.push(row); row = []; value = "";
    } else value += c;
  }
  if (quoted) throw new Error("The file contains an unclosed quoted field.");
  if (value || row.length) { row.push(value); rows.push(row); }
  return rows;
}
export function encodeDelimited(rows: string[][], separator = ",", protectFormulas = true): string {
  return rows.map((row) => row.map((input) => {
    const value = protectFormulas && /^[\s]*[=+@-]/.test(input) ? `'${input}` : input;
    return value.includes(separator) || /["\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }).join(separator)).join("\r\n");
}
