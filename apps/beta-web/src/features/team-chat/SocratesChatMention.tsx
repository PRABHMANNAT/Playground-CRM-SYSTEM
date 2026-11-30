import { Fragment } from 'react';
import { CornerDownLeft, Unplug } from 'lucide-react';
import { SocratesLogo } from '../../components/ui/SocratesLogo';
import { socratesMentionRanges } from './socratesMention';
import { PLAYGROUND_CHAT_ANSWERS, type PlaygroundChatAnswer } from '../../../../../shared/playground-chat-answers';
import './socrates-chat-mention.css';

export function SocratesMentionPicker({ onSelect, connected }: { onSelect: () => void; connected?: boolean }) {
  return <div id="socrates-mention-options" className="pg-socrates-mention-picker" role="listbox" aria-label="Mention an agent">
    <button type="button" id="socrates-mention-option" role="option" aria-selected="true" onMouseDown={(event) => event.preventDefault()} onClick={onSelect}>
      <span className="pg-socrates-chat-avatar" aria-hidden="true"><SocratesLogo size={14} /></span>
      <span><strong>Socrates <small>Agent</small></strong><span>{connected ? 'Ask a question' : '3 Playground answers ready'}</span></span>
      <CornerDownLeft size={15} aria-hidden="true" />
    </button>
  </div>;
}

export function SocratesMentionText({ text }: { text: string }) {
  const ranges = socratesMentionRanges(text);
  if (!ranges.length) return <>{text}</>;
  return <>{ranges.map((range, index) => <Fragment key={range.start}>{text.slice(index ? ranges[index - 1].end : 0, range.start)}<span className="pg-socrates-mention-token">{text.slice(range.start, range.end)}</span></Fragment>)}{text.slice(ranges.at(-1)!.end)}</>;
}

function PresetAnswerText({ reply }: { reply: PlaygroundChatAnswer }) {
  // Link the verified competitor names in place, without a second block of source links.
  const sources = reply.sources ?? [];
  const pattern = sources.length ? new RegExp(`(${sources.map((source) => source.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g') : null;
  return <p>{pattern ? reply.answer.split(pattern).map((part, index) => {
    const source = sources.find((entry) => entry.label === part);
    return source ? <a key={index} href={source.url} target="_blank" rel="noopener noreferrer">{part}</a> : <Fragment key={index}>{part}</Fragment>;
  }) : reply.answer}</p>;
}

export function SocratesChatResponse({ reply, answer, failed, connected }: { reply: PlaygroundChatAnswer | null; answer?: string; failed?: boolean; connected?: boolean }) {
  const hasAnswer = Boolean(reply || answer);
  return <aside className={`pg-socrates-chat-response ${hasAnswer ? 'has-preset-answer' : ''}`} aria-label={reply ? 'Socrates preset answer' : answer ? 'Socrates AI answer' : 'Socrates response status'}>
    <span className="pg-socrates-chat-avatar" aria-hidden="true"><SocratesLogo size={14} /></span>
    <div><header><strong>Socrates</strong><span>{reply ? 'Preset' : answer ? 'AI' : 'Agent'}</span></header>
      {reply ? <PresetAnswerText reply={reply} /> : answer ? <p>{answer}</p> : failed ? <p>Couldn’t answer this question. Send it again to retry.</p> : connected ? <p>No AI reply yet.</p> : <><p>Choose a preset question below. Other questions need an API connection.</p><span className="pg-socrates-api-state"><Unplug size={12} aria-hidden="true" />API not connected</span></>}
    </div>
  </aside>;
}

export function SocratesComposerStatus({ onQuestion, disabled }: { onQuestion: (question: string) => void; disabled: boolean }) {
  return <div className="pg-socrates-presets"><div className="pg-socrates-composer-status"><span aria-hidden="true"><SocratesLogo size={9} /></span><strong>Socrates</strong><span>3 preset answers</span></div>
    <div className="pg-socrates-preset-questions" role="group" aria-label="Playground preset questions">{PLAYGROUND_CHAT_ANSWERS.map((entry) => <button key={entry.id} type="button" disabled={disabled} onClick={() => onQuestion(entry.question)}>{entry.question}</button>)}</div>
  </div>;
}
