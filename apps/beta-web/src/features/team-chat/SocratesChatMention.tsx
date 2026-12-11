import { Fragment, useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from 'react';
import { CornerDownLeft, Unplug } from 'lucide-react';
import { SocratesLogo } from '../../components/ui/SocratesLogo';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { chatMentionRanges, type ChatMentionPerson } from '../../../../../shared/chat-mentions';
import { PLAYGROUND_CHAT_ANSWERS, type PlaygroundChatAnswer } from '../../../../../shared/playground-chat-answers';
import { chatLinkRanges } from '../../../../../shared/chat-message-text';
import './socrates-chat-mention.css';

export function ChatMentionPicker({ options, selected, onSelect, connected }: { options: ChatMentionPerson[]; selected: number; onSelect: (handle: string) => void; connected?: boolean }) {
  return <div id="chat-mention-options" className="pg-socrates-mention-picker" role="listbox" aria-label="Mention a teammate or Socrates">
    {options.map(({ key, name, handle }, index) => <button key={key} type="button" id={`chat-mention-option-${index}`} role="option" aria-selected={index === selected} onMouseDown={(event) => event.preventDefault()} onClick={() => onSelect(handle)}>
      {handle === 'Socrates' ? <span className="pg-socrates-chat-avatar" aria-hidden="true"><SocratesLogo size={14} /></span> : <FounderAvatar person={key} size={30} decorative />}
      <span><strong>{name}</strong><span>{handle === 'Socrates' ? (connected ? 'Ask a question' : 'Playground questions') : `@${handle}`}</span></span>
      {index === selected && <CornerDownLeft size={15} aria-hidden="true" />}
    </button>)}
  </div>;
}

function ChatLinks({ text }: { text: string }) {
  const links = chatLinkRanges(text);
  return <>{links.map((link, index) => <Fragment key={link.start}>
    {text.slice(index ? links[index - 1].end : 0, link.start)}
    <a className="pg-chat-link" href={link.href} target="_blank" rel="noopener noreferrer">{text.slice(link.start, link.end)}</a>
  </Fragment>)}{text.slice(links.at(-1)?.end ?? 0)}</>;
}

export function ChatMentionText({ text, people, includeSocrates = true, linkify = true }: { text: string; people: ChatMentionPerson[]; includeSocrates?: boolean; linkify?: boolean }) {
  const renderText = (value: string) => linkify ? <ChatLinks text={value} /> : value;
  const links = linkify ? chatLinkRanges(text) : [];
  const ranges = chatMentionRanges(text).filter(({ start, end }) => !links.some((link) => start < link.end && end > link.start)).filter(({ handle }) => handle === 'socrates'
    ? includeSocrates
    : people.some((person) => person.handle === (handle === 'adhiraj' ? 'adi' : handle)));
  if (!ranges.length) return <>{renderText(text)}</>;
  return <>{ranges.map((range, index) => <Fragment key={range.start}>
    {renderText(text.slice(index ? ranges[index - 1].end : 0, range.start))}
    <span className={range.handle === 'socrates' ? 'pg-socrates-mention-token' : 'pg-chat-mention-token'}>{text.slice(range.start, range.end)}</span>
  </Fragment>)}{renderText(text.slice(ranges.at(-1)!.end))}</>;
}

type ChatMentionDraftProps = Omit<ComponentPropsWithoutRef<'textarea'>, 'value' | 'onScroll'> & {
  value: string;
  people: ChatMentionPerson[];
  editorRef: RefObject<HTMLTextAreaElement>;
};

export function ChatMentionDraft({ value, people, editorRef, ...props }: ChatMentionDraftProps) {
  const backdrop = useRef<HTMLDivElement>(null);

  // The textarea still owns the text, cursor, selection and IME. Only the highlights are mirrored.
  useLayoutEffect(() => {
    if (backdrop.current && editorRef.current) backdrop.current.scrollTop = editorRef.current.scrollTop;
  }, [value, editorRef]);

  return <div className="pg-chat-draft">
    <div className="pg-chat-draft-backdrop" ref={backdrop} aria-hidden="true">
      <ChatMentionText text={value} people={people} includeSocrates={false} linkify={false} />{value.endsWith('\n') ? '\u200b' : null}
    </div>
    <textarea {...props} ref={editorRef} value={value} onScroll={(event) => {
      if (backdrop.current) backdrop.current.scrollTop = event.currentTarget.scrollTop;
    }} />
  </div>;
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
      {reply ? <PresetAnswerText reply={reply} /> : answer ? <p><ChatLinks text={answer} /></p> : failed ? <p>Couldn’t answer this question. Send it again to retry.</p> : connected ? <p>No AI reply yet.</p> : <><p>Choose a preset question below. Other questions need an API connection.</p><span className="pg-socrates-api-state"><Unplug size={12} aria-hidden="true" />API not connected</span></>}
    </div>
  </aside>;
}

export function SocratesComposerStatus({ onQuestion, disabled }: { onQuestion: (question: string) => void; disabled: boolean }) {
  return <div className="pg-socrates-presets"><div className="pg-socrates-composer-status"><span aria-hidden="true"><SocratesLogo size={9} /></span><strong>Socrates</strong><span>3 preset answers</span></div>
    <div className="pg-socrates-preset-questions" role="group" aria-label="Playground preset questions">{PLAYGROUND_CHAT_ANSWERS.map((entry) => <button key={entry.id} type="button" disabled={disabled} onClick={() => onQuestion(entry.question)}>{entry.question}</button>)}</div>
  </div>;
}
