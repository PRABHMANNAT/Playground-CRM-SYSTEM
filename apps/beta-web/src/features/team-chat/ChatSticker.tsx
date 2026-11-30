import { chatSticker, stickerPunchline } from '../../../../../shared/chat-stickers';
import { stickerImageUrl } from './stickers';
import './stickers.css';

export function ChatSticker({ id, compact = false }: { id: string; compact?: boolean }) {
  const sticker = chatSticker(id);
  const url = stickerImageUrl(id);
  if (!sticker || !url) return <span>Sticker unavailable</span>;
  const punchline = stickerPunchline(sticker);
  if (punchline) return <span className={`pg-sticker-captioned${compact ? ' is-compact' : ''}`} role="img" aria-label={sticker.name} title={sticker.name}><img src={url} alt="" loading="lazy" decoding="async" /><span className="pg-sticker-punchline">{punchline}</span></span>;
  return <img className={compact ? 'pg-sticker-image is-compact' : 'pg-sticker-image'} src={url} alt={sticker.name} title={sticker.name} loading="lazy" decoding="async" />;
}
