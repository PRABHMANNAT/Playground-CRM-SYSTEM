import { apiJson } from '../../lib/api';
import type { KnowledgeEntry } from './knowledge';

export const EVIDENCE_KINDS = ['note', 'transcript', 'summary', 'recording'] as const;
export type EvidenceKind = typeof EVIDENCE_KINDS[number];
export const EVIDENCE_LABELS: Record<EvidenceKind, string> = { note: 'Meeting notes', transcript: 'Transcript', summary: 'Summary', recording: 'Recording link' };
export function evidenceKind(entry: KnowledgeEntry): EvidenceKind {
  return EVIDENCE_KINDS.find((kind) => entry.tags.includes(`meet-kind:${kind}`)) ?? (entry.type === 'manual_transcript' ? 'transcript' : 'note');
}
export function evidenceMeetingId(entry: KnowledgeEntry) { return entry.tags.find((tag) => tag.startsWith('meet-event:'))?.slice(11); }
export function isMeetingEvidence(entry: KnowledgeEntry) { return ['meeting_note', 'manual_transcript'].includes(entry.type) || entry.tags.some((tag) => tag.startsWith('meet-kind:')); }
export function safeMeetingUrl(value: string | null | undefined) {
  try { const url = new URL(value ?? ''); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
}
export function meetingEvidenceInput(input: { kind: EvidenceKind; title: string; body: string; meetingId: string; startsAt?: string }) {
  if (!input.title.trim() || !input.body.trim()) throw new Error('Add a title and some content.');
  if (input.body.length > 60000) throw new Error('Keep the text under 60,000 characters.');
  if (input.kind === 'recording' && !safeMeetingUrl(input.body.trim())) throw new Error('Add a valid recording link beginning with https://.');
  return { title: input.title.trim(), body: input.body.trim(), type: input.kind === 'transcript' ? 'manual_transcript' : 'meeting_note',
    tags: ['meetings', `meet-kind:${input.kind}`, ...(input.meetingId ? [`meet-event:${input.meetingId}`] : [])],
    ...(input.startsAt ? { sourceDate: input.startsAt } : {}),
  };
}
export const saveMeetingEvidence = (projectId: string, input: Parameters<typeof meetingEvidenceInput>[0]) => apiJson<KnowledgeEntry>(`/v1/projects/${projectId}/context`, { method: 'POST', body: JSON.stringify(meetingEvidenceInput(input)) });
