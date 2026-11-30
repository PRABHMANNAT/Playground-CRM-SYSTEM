import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Search, Sticker, X } from 'lucide-react';
import { CHAT_STICKERS, CHAT_STICKER_CATEGORIES, stickerPunchline } from '../../../../../shared/chat-stickers';
import credits from '../../assets/chat-stickers/CREDITS.txt?raw';
import { stickerImageUrl } from './stickers';
import './stickers.css';

export function StickerPicker({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [showCredits, setShowCredits] = useState(false);
  useEffect(() => {
    if (open) { dialog.current?.showModal(); search.current?.focus(); }
    else dialog.current?.close();
  }, [open]);
  useEffect(() => { results.current?.scrollTo({ top: 0 }); }, [query, category]);
  const matches = CHAT_STICKERS.filter((sticker) => (category === 'All' || sticker.categories.includes(category)) && `${sticker.name} ${sticker.keywords.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <dialog ref={dialog} className="pg-sticker-picker" aria-labelledby="sticker-picker-title" onCancel={onClose} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose(); } }}>
    <header><span className="pg-sticker-heading"><Sticker size={21} /><h2 id="sticker-picker-title">{showCredits ? 'Sticker credits' : 'Stickers'}</h2></span><button type="button" className="pg-sticker-close" aria-label="Close stickers" onClick={onClose}><X size={20} /></button></header>
    {showCredits ? <><button type="button" className="pg-sticker-back" onClick={() => setShowCredits(false)}><ArrowLeft size={16} /> Back to stickers</button><pre className="pg-sticker-credits">{credits}</pre></> : <>
      <label className="pg-sticker-search"><Search size={18} /><span className="sr-only">Search stickers</span><input ref={search} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stickers" type="search" /></label>
      <label className="pg-sticker-category"><span>Collection</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{['All', ...CHAT_STICKER_CATEGORIES].map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
      <div ref={results} className="pg-sticker-grid" aria-label="Sticker results">{matches.map((sticker) => <button key={sticker.id} type="button" className={stickerPunchline(sticker) ? 'has-punchline' : undefined} aria-label={`Choose ${sticker.name}`} title={sticker.name} onClick={() => { onSelect(sticker.id); onClose(); }}><img src={stickerImageUrl(sticker.id)} alt="" loading="lazy" decoding="async" />{stickerPunchline(sticker) && <span className="pg-sticker-punchline">{stickerPunchline(sticker)}</span>}</button>)}{!matches.length && <p className="pg-sticker-empty">No stickers found. Try another search.</p>}</div>
      <footer><span role="status">{matches.length} {matches.length === 1 ? 'sticker' : 'stickers'}</span><button type="button" onClick={() => setShowCredits(true)}>Credits</button></footer>
    </>}
  </dialog>;
}
