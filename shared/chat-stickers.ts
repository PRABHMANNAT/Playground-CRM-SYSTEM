import catalog from './chat-stickers.json' with { type: 'json' };

export type ChatSticker = typeof catalog[number];
export const CHAT_STICKERS: readonly ChatSticker[] = catalog;
export const CHAT_STICKER_CATEGORIES = [...new Set(catalog.flatMap((sticker) => sticker.categories))];
const byId = new Map(catalog.map((sticker) => [sticker.id, sticker]));
export function chatSticker(id: string) { return byId.get(id); }
export function stickerPunchline(sticker: Pick<ChatSticker, 'name' | 'categories'>) {
  if (!sticker.categories.includes('People & punchlines')) return '';
  return sticker.name.split(' · ').slice(1).join(' · ').trim();
}
export function stickerAttachment(id: string) {
  const sticker = chatSticker(id);
  if (!sticker) throw new Error('Choose a sticker from the library.');
  return { stickerId: sticker.id, name: sticker.name, mime: sticker.mime, size: sticker.size };
}
