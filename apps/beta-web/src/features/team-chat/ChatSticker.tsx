import { chatSticker } from '../../../../../shared/chat-stickers';
import { stickerImageUrl } from './stickers';
import './stickers.css';

export function ChatSticker({ id, compact = false }: { id: string; compact?: boolean }) {
  const sticker = chatSticker(id);
  const url = stickerImageUrl(id);
  if (!sticker || !url) return <span>Sticker unavailable</span>;
  return <img className={compact ? 'pg-sticker-image is-compact' : 'pg-sticker-image'} src={url} alt={sticker.name} title={sticker.name} loading="lazy" decoding="async" />;
}
