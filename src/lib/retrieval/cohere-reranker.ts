import type { RetrievalCandidate } from "./types.js";

export async function cohereRerank(input: {
  apiKey: string;
  model: string;
  query: string;
  candidates: RetrievalCandidate[];
  topK: number;
  minScore: number;
}): Promise<RetrievalCandidate[]> {
  const response = await fetch("https://api.cohere.com/v2/rerank", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: input.model,
      query: input.query,
      documents: input.candidates.map((candidate) => candidate.contextualContent ?? candidate.content),
      top_n: Math.min(input.topK, input.candidates.length)
    })
  });

  if (!response.ok) {
    throw new Error(`Cohere rerank failed with ${response.status}`);
  }

  const payload = (await response.json()) as {
    results?: Array<{ index: number; relevance_score?: number }>;
  };
  const ranked: RetrievalCandidate[] = [];
  for (const result of payload.results ?? []) {
      const candidate = input.candidates[result.index];
      if (!candidate) continue;
      const relevance = typeof result.relevance_score === "number" ? result.relevance_score : candidate.finalScore;
      if (relevance < input.minScore) continue;
      ranked.push({
        ...candidate,
        finalScore: relevance,
        retrievalStage: "reranked" as const,
        whySelected: `${candidate.whySelected ?? "candidate"}; cohere=${relevance.toFixed(3)}`
      });
  }

  return ranked.slice(0, input.topK);
}
