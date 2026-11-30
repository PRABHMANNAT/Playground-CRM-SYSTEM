import { Fragment } from 'react';
import { CornerDownLeft, Unplug } from 'lucide-react';
import { SocratesLogo } from '../../components/ui/SocratesLogo';
import { socratesMentionRanges } from './socratesMention';
import './socrates-chat-mention.css';

export function SocratesMentionPicker({ onSelect }: { onSelect: () => void }) {
  return <div id="socrates-mention-options" className="pg-socrates-mention-picker" role="listbox" aria-label="Mention an agent">
    <button type="button" id="socrates-mention-option" role="option" aria-selected="true" onMouseDown={(event) => event.preventDefault()} onClick={onSelect}>
      <span className="pg-socrates-chat-avatar" aria-hidden="true"><SocratesLogo size={14} /></span>
      <span><strong>Socrates <small>Agent</small></strong><span>Ask in this conversation</span></span>
      <CornerDownLeft size={15} aria-hidden="true" />
    </button>
  </div>;
}

export function SocratesMentionText({ text }: { text: string }) {
  const ranges = socratesMentionRanges(text);
  if (!ranges.length) return <>{text}</>;
  return <>{ranges.map((range, index) => <Fragment key={range.start}>{text.slice(index ? ranges[index - 1].end : 0, range.start)}<span className="pg-socrates-mention-token">{text.slice(range.start, range.end)}</span></Fragment>)}{text.slice(ranges.at(-1)!.end)}</>;
}

/** Interface-only state: no generated answer, agent message or API request is created. */
export function SocratesChatResponse() {
  return <aside className="pg-socrates-chat-response" aria-label="Socrates response status">
    <span className="pg-socrates-chat-avatar" aria-hidden="true"><SocratesLogo size={14} /></span>
    <div><header><strong>Socrates</strong><span>Agent</span></header><p>I can reply here once my API is connected.</p><span className="pg-socrates-api-state"><Unplug size={12} aria-hidden="true" />API not connected</span></div>
  </aside>;
}

export function SocratesComposerStatus() {
  return <div className="pg-socrates-composer-status"><span aria-hidden="true"><SocratesLogo size={9} /></span><strong>Socrates tagged</strong><span>API not connected yet</span></div>;
}
