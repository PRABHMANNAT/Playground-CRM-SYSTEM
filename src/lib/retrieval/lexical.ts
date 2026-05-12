export function tokenizeQuery(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2);
}
export function exactPhraseScore(query: string, content: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery.length < 4) {
    return 0;
  }

  return content.toLowerCase().includes(normalizedQuery) ? 1 : 0;
}

export function lexicalScore(query: string, content: string) {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) {
    return 0;
  }

  const lower = content.toLowerCase();
  const matched = tokens.filter((token) => lower.includes(token)).length;
  const tokenScore = matched / tokens.length;
  const phraseBoost = exactPhraseScore(query, content) * 0.25;

  return Math.min(1, tokenScore + phraseBoost);
}
