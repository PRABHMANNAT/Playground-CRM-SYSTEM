import { apiBlob, apiJson } from '../../lib/api';
import type { DiscussionDetail, DiscussionFeed, DiscussionKind, DiscussionNotice } from '../../../../../shared/discussions';

const root = (projectId: string) => `/v1/projects/${projectId}/discussions`;
const json = (method: string, value: unknown = {}) => ({ method, body: JSON.stringify(value) });

export const discussionApi = {
  list(projectId: string, query: URLSearchParams, signal?: AbortSignal) {
    return apiJson<DiscussionFeed>(`${root(projectId)}?${query}`, { signal });
  },
  detail(projectId: string, id: string, signal?: AbortSignal) {
    return apiJson<DiscussionDetail>(`${root(projectId)}/${id}`, { signal });
  },
  create(projectId: string, input: { kind: DiscussionKind; title: string; body: string; otherPartyId?: string; options?: string[] }, image: File | null) {
    if (!image) return apiJson<{ id: string }>(root(projectId), json('POST', input));
    const data = new FormData();
    data.append('discussion', JSON.stringify(input));
    data.append('image', image);
    return apiJson<{ id: string }>(root(projectId), { method: 'POST', body: data });
  },
  image: (projectId: string, id: string) => apiBlob(`${root(projectId)}/${id}/image`),
  vote: (projectId: string, id: string, optionIndex: number) => apiJson(`${root(projectId)}/${id}/vote`, json('PUT', { optionIndex })),
  feedback: (projectId: string, id: string, body: string, resolved: boolean) => apiJson<{ closed: boolean }>(`${root(projectId)}/${id}/feedback`, json('PUT', { body, resolved })),
  close: (projectId: string, id: string) => apiJson(`${root(projectId)}/${id}/close`, json('POST')),
  advice: (projectId: string, id: string) => apiJson<{ points: string[]; generated: boolean }>(`${root(projectId)}/${id}/advice`, json('POST')),
  notices: (projectId: string, signal: AbortSignal) => apiJson<DiscussionNotice[]>(`${root(projectId)}/notices`, { signal }),
  markSeen: (projectId: string, id: string, through: string) => apiJson(`${root(projectId)}/${id}/seen`, json('PUT', { through })),
};

export const DISCUSSION_NOTICES_CHANGED = 'playground:discussion-notices-changed';
