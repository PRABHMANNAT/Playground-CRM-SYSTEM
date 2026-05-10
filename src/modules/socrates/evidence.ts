import type { RetrievalCandidate } from "../../lib/retrieval/types.js";

export interface SocratesBudgetConfig {
  maxContextTokens: number;
  maxHistoryTurns: number;
  rerankTopK: number;
}

export interface SocratesEvidenceTelemetry {
  estimatedInputTokens: number;
  evidenceItemsBeforeBudget: number;
  evidenceItemsAfterBudget: number;
  budgetTruncated: boolean;
  truncationReason: string | null;
}

export interface SocratesEvidencePack {
  candidates: RetrievalCandidate[];
  telemetry: SocratesEvidenceTelemetry;
}

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

function candidateText(candidate: RetrievalCandidate): string {
  return candidate.contextualContent ?? candidate.content;
}

function compactCandidate(candidate: RetrievalCandidate, maxExcerptChars: number): RetrievalCandidate {
  const contextualContent = candidate.contextualContent
    ? candidate.contextualContent.slice(0, maxExcerptChars)
    : undefined;
  return {
    ...candidate,
    content: candidate.content.slice(0, maxExcerptChars),
    contextualContent,
  };
}

function isSelectedCandidate(
  candidate: RetrievalCandidate,
  selectedRefId?: string,
  selectedSectionId?: string,
  selectedNodeId?: string
): boolean {
  return (
    Boolean(selectedRefId && candidate.id === selectedRefId) ||
    Boolean(selectedSectionId && candidate.documentSectionId === selectedSectionId) ||
    Boolean(selectedNodeId && candidate.id === selectedNodeId)
  );
}

function sourceDiversityKey(candidate: RetrievalCandidate): string {
  return `${candidate.sourceType}:${candidate.containerId ?? candidate.documentSectionId ?? candidate.id}`;
}

export function buildSocratesEvidencePack(input: {
  candidates: RetrievalCandidate[];
  userQuery: string;
  recentHistory: Array<{ role: "user" | "assistant"; content: string }>;
  selectedRefId?: string;
  selectedSectionId?: string;
  selectedNodeId?: string;
  budget: SocratesBudgetConfig;
}): SocratesEvidencePack {
  const reservedPromptTokens = 900;
  const historyTokens = input.recentHistory
    .slice(-input.budget.maxHistoryTurns)
    .reduce((sum, turn) => sum + estimateTokens(turn.content.slice(0, 400)), 0);
  const queryTokens = estimateTokens(input.userQuery);
  const evidenceBudget = Math.max(
    0,
    input.budget.maxContextTokens - reservedPromptTokens - historyTokens - queryTokens
  );

  const maxExcerptChars = Math.min(900, Math.max(280, Math.floor((evidenceBudget * 4) / Math.max(1, input.budget.rerankTopK))));
  const compacted = input.candidates.slice(0, input.budget.rerankTopK).map((candidate) =>
    compactCandidate(candidate, maxExcerptChars)
  );

  const selected = compacted.filter((candidate) =>
    isSelectedCandidate(candidate, input.selectedRefId, input.selectedSectionId, input.selectedNodeId)
  );
  const regular = compacted.filter((candidate) => !selected.includes(candidate));
  const ordered = [...selected, ...regular];
  const hasDiverseSources = new Set(ordered.map(sourceDiversityKey)).size > 1;

  const kept: RetrievalCandidate[] = [];
  const sourceCounts = new Map<string, number>();
  let usedEvidenceTokens = 0;
  let truncated = false;

  for (const candidate of ordered) {
    const selectedCandidate = isSelectedCandidate(candidate, input.selectedRefId, input.selectedSectionId, input.selectedNodeId);
    const sourceKey = sourceDiversityKey(candidate);
    const sourceCount = sourceCounts.get(sourceKey) ?? 0;
    if (!selectedCandidate && hasDiverseSources && sourceCount >= 2) {
      truncated = true;
      continue;
    }

    const nextTokens = estimateTokens(candidateText(candidate)) + 40;
    if (kept.length > 0 && usedEvidenceTokens + nextTokens > evidenceBudget) {
      truncated = true;
      continue;
    }
    if (kept.length === 0 || usedEvidenceTokens + nextTokens <= evidenceBudget) {
      kept.push(candidate);
      sourceCounts.set(sourceKey, sourceCount + 1);
      usedEvidenceTokens += nextTokens;
    }
  }

  return {
    candidates: kept,
    telemetry: {
      estimatedInputTokens: reservedPromptTokens + historyTokens + queryTokens + usedEvidenceTokens,
      evidenceItemsBeforeBudget: input.candidates.length,
      evidenceItemsAfterBudget: kept.length,
      budgetTruncated: truncated || kept.length < compacted.length,
      truncationReason: truncated || kept.length < compacted.length ? "context_budget" : null,
    },
  };
}
