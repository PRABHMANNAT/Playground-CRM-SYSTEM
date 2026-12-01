import { apiJson } from '../../lib/api';
import { MEMORY_ASSETS, type MemoryLibrary, type MemoryLink, type MemorySource, type MemorySection } from '../../../../../shared/memory-library';
export const emptyMemoryLibrary = (): MemoryLibrary => ({ sections: [], placements: [], assets: MEMORY_ASSETS, links: [] });
export const previewMemoryLibrary = (): MemoryLibrary => ({ sections: [{ id: 'preview-images', name: 'Image assets', systemKey: 'images' }, { id: 'preview-important', name: 'Important files', systemKey: 'important' }], placements: MEMORY_ASSETS.map((asset) => ({ id: asset.id, sourceKind: 'asset', sourceId: asset.id, sectionId: asset.kind === 'image' ? 'preview-images' : 'preview-important' })), assets: MEMORY_ASSETS, links: [] });
const root = (projectId: string) => `/v1/projects/${projectId}/memory`;
export const memoryLibraryApi = {
  list: (projectId: string, signal?: AbortSignal) => apiJson<MemoryLibrary>(root(projectId), { signal }),
  saveLink: (projectId: string, url: string, title: string, sectionId?: string) => apiJson<MemoryLink>(`${root(projectId)}/links`, { method: 'POST', body: JSON.stringify({ url, title, sectionId }) }),
  section: (projectId: string, name: string, id?: string) => apiJson<MemorySection>(`${root(projectId)}/sections${id ? `/${id}` : ''}`, { method: id ? 'PATCH' : 'POST', body: JSON.stringify({ name }) }),
  rename: (projectId: string, source: MemorySource, title: string) => apiJson<{ title: string }>(`${root(projectId)}/item-title`, { method: 'PATCH', body: JSON.stringify({ source, title }) }),
  organize: (projectId: string, source: MemorySource, toSectionId: string, mode: 'copy' | 'move' = 'copy', fromSectionId: string | null = null) => apiJson<{ ok: true }>(`${root(projectId)}/organize`, { method: 'POST', body: JSON.stringify({ source, toSectionId, mode, fromSectionId }) }),
};
