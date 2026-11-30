export type SocratesChatMetadata = { title: string; draft: string; revision: number; savedAt: string | null };
export function socratesChatMetadata(value: unknown): SocratesChatMetadata {
  const chat = value && typeof value === 'object' && 'chat' in value ? value.chat : null;
  if (!chat || typeof chat !== 'object') return { title: '', draft: '', revision: 0, savedAt: null };
  const data = chat as Partial<SocratesChatMetadata>;
  return { title: typeof data.title === 'string' ? data.title.slice(0, 120) : '', draft: typeof data.draft === 'string' ? data.draft.slice(0, 8000) : '', revision: Number.isInteger(data.revision) && Number(data.revision) >= 0 ? Number(data.revision) : 0, savedAt: typeof data.savedAt === 'string' ? data.savedAt : null };
}
/** Page-context updates must not discard a saved draft. */
export function withSocratesChatMetadata(viewerState: unknown, previous: unknown) {
  const state = viewerState && typeof viewerState === 'object' ? viewerState : {};
  const chat = socratesChatMetadata(previous);
  return chat.revision ? { ...state, chat } : viewerState;
}
