/** Incremental SSE framing; handles split UTF-8 chunks through the caller's decoder. */
export function takeSseFrames(buffer: string): { events: Array<{ event: string; data: unknown }>; rest: string } {
  const events: Array<{ event: string; data: unknown }> = [];
  let source = buffer.replace(/\r\n/g, "\n"); let end: number;
  while ((end = source.indexOf("\n\n")) >= 0) {
    const block = source.slice(0, end); source = source.slice(end + 2); let event = "message"; const data: string[] = [];
    for (const line of block.split("\n")) { if (line.startsWith("event:")) event = line.slice(6).trim(); if (line.startsWith("data:")) data.push(line.slice(5).trimStart()); }
    if (data.length) events.push({ event, data: JSON.parse(data.join("\n")) });
  }
  return { events, rest: source };
}
