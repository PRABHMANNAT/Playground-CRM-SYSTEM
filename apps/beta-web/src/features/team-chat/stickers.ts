import { chatSticker } from '../../../../../shared/chat-stickers';

// Emit separate, cacheable images instead of embedding the pack in JavaScript.
const files = import.meta.glob('../../assets/chat-stickers/*.{webp,svg}', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
export function stickerImageUrl(id: string) {
  const sticker = chatSticker(id);
  return sticker ? files[`../../assets/chat-stickers/${sticker.file}`] : undefined;
}
