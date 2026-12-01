import { playgroundChatAnswer } from '../../../../shared/playground-chat-answers';
import { Fragment, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, AtSign, Check, Clock, ChevronDown, FileText, Info, ListChecks, MessageCircle, Paperclip, Pin, PinOff, Plus, Search, Send, Smile, Sticker, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { FOUNDERS } from "../features/company/types";
import { useTeamChat, useTeamChatStore, type ChatAttachment, type TeamMessage } from "../features/team-chat/store";
import { useLocalProfiles } from "../features/accounts/localAccounts";
import { useAuth } from "../context/AuthContext";
import { FounderAvatar, findFounder } from "../components/ui/FounderAvatar";
import "../styles/team-chat.css";
import "../features/team-chat/pins.css";
import { ChatSticker } from "../features/team-chat/ChatSticker";
import { stickerAttachment } from "../../../../shared/chat-stickers";
import { ChatAvatar } from "../features/team-chat/ChatAvatar";
import { ChatAttachmentView } from "../features/team-chat/ChatAttachmentView";
import { MediaDraftDialog } from "../features/team-chat/MediaDraftDialog";
import { ScheduleMessageDialog } from "../features/team-chat/ScheduleMessageDialog";
import { CHAT_ACCEPT, chatFileMetadata, attachmentSummary } from "../../../../shared/chat-media";

import { SocratesChatResponse, SocratesComposerStatus, ChatMentionPicker, ChatMentionText, ChatMentionDraft } from "../features/team-chat/SocratesChatMention";
import { socratesMentionRanges } from "../features/team-chat/socratesMention";
import { chatMentionQuery, insertChatMention } from "../../../../shared/chat-mentions";
import { apiJson } from "../lib/api";

function PersonAvatar({ person, name, small = false }: { person: string; name?: string; small?: boolean }) {
  const founder = findFounder(person) ?? (name ? findFounder(name) : undefined);
  if (founder) return <FounderAvatar person={founder.id} className={`pg-person-avatar ${small ? "is-small" : ""}`} decorative />;
  return <span className={`pg-person-avatar ${small ? "is-small" : ""}`} data-person={person} aria-hidden="true">{(name ?? FOUNDERS.find((founder) => founder.id === person)?.name ?? "You").split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>;
}
const StickerPicker = lazy(() => import("../features/team-chat/StickerPicker").then((module) => ({ default: module.StickerPicker })));
const EMOJIS = ["👍", "❤️", "🙌", "🎉", "👀", "✅"];
const time = (value: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
const dayLabel = (value: string) => new Date(value).toDateString() === new Date().toDateString() ? "Today" : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));

export function TeamChatPage() {
  const { scope, conversations, people, preview, error: connectionError } = useTeamChat();
  const { user, ai, activeProject } = useAuth();
  const actor = user?.founderId ?? user?.id ?? "you";
  const profiles = useLocalProfiles((state) => state.profiles);
  const [params, setParams] = useSearchParams();
  const active = conversations.find((conversation) => conversation.id === params.get("channel")) ?? conversations[0];
  const [conversationSearch, setConversationSearch] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showDetails, setShowDetails] = useState(() => window.matchMedia("(min-width: 1280px)").matches);
  const [showConversations, setShowConversations] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<Record<string, ChatAttachment | undefined>>({});
  const [error, setError] = useState("");
  const [mediaDraft, setMediaDraft] = useState<{ file: File; target: string } | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const fileBusy = mediaDraft !== null;
  const [sending, setSending] = useState(false);
  const [pinJump, setPinJump] = useState<{ conversationId: string; messageId: string }>();
  const pendingPins = useRef(new Set<string>());
  const [pinRequests, setPinRequests] = useState<ReadonlySet<string>>(() => new Set());
  const sendInFlight = useRef(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [mentionCaret, setMentionCaret] = useState(0);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [fetchedMessage, setFetchedMessage] = useState<{ channel: string; message: TeamMessage }>();
  const [dismissedMention, setDismissedMention] = useState(false);
  const [channelName, setChannelName] = useState("");
  const [channelDescription, setChannelDescription] = useState("");
  const [channelError, setChannelError] = useState("");
  const createDialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const pendingMentionCaret = useRef<number | null>(null);
  const conversationId = active?.id ?? "general";
  const draft = drafts[conversationId] ?? "";
  const attachment = attachments[conversationId];
  const mentionQuery = !dismissedMention && !sending && active ? chatMentionQuery(draft, mentionCaret) : null;
  const chatPeople = people.filter((person) => active?.members.includes(person.key));
  const mentionOptions = mentionQuery ? [
    ...chatPeople.filter((person) => person.key !== actor),
    { key: 'socrates-agent', handle: 'Socrates', name: 'Socrates' },
  ].filter((person) => person.handle.toLowerCase().startsWith(mentionQuery.query) || person.name.toLowerCase().startsWith(mentionQuery.query)) : [];
  const activeOption = Math.min(mentionIndex, Math.max(0, mentionOptions.length - 1));
  const hasSocratesMention = socratesMentionRanges(draft).length > 0;
  const filtered = conversations.filter((conversation) => conversation.name.toLowerCase().includes(conversationSearch.toLowerCase()));
  const displayedMessages = active?.messages.filter((message) => `${message.text} ${message.sender}`.toLowerCase().includes(messageSearch.toLowerCase())) ?? [];
  const pinned = [
    ...(active?.messages.filter((message) => message.pinned).reverse() ?? []),
    ...(active?.olderPinnedMessages ?? []),
  ];
  const selectedPinId = pinJump?.conversationId === conversationId && pinned.some((message) => message.id === pinJump.messageId)
    ? pinJump.messageId
    : undefined;
  const earlierPin = !messageSearch && selectedPinId
    ? active?.olderPinnedMessages?.find((message) => message.id === selectedPinId)
    : undefined;
  const linkedId = params.get("channel") === active?.id ? params.get("message") : null;
  const linkedInHistory = Boolean(linkedId && active?.messages.some((message) => message.id === linkedId));
  const earlierMention = !linkedInHistory && fetchedMessage?.channel === conversationId && fetchedMessage.message.id === linkedId
    ? fetchedMessage.message : undefined;
  const jumpId = selectedPinId ?? linkedId;
  const authorName = (sender: string) => sender === "you" ? "Local preview" : profiles.find((profile) => profile.id === sender)?.displayName ?? people.find((person) => person.key === sender)?.name ?? FOUNDERS.find((founder) => founder.id === sender)?.name ?? sender;
  const draftKey = `playground-team-drafts-v1:${scope}:${actor}`;
  useEffect(() => {
    try { const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? "{}"); setDrafts(saved && typeof saved === "object" ? Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === "string")) : {}); } catch { setDrafts({}); }
    setAttachments({});
  }, [draftKey]);
  function updateDraft(text: string) {
    setDismissedMention(false);
    setMentionIndex(0);
    setDrafts((current) => {
      const next = { ...current, [conversationId]: text };
      try { sessionStorage.setItem(draftKey, JSON.stringify(next)); } catch { /* The current draft remains editable. */ }
      return next;
    });
  }
  function chooseMention(handle: string) {
    const field = composer.current;
    const range = mentionQuery ?? { start: field?.selectionStart ?? draft.length, end: field?.selectionEnd ?? draft.length };
    const next = insertChatMention(draft, handle, range.start, range.end);
    if (next.text.length > 4000) { setError("Make room for the mention. Messages can contain up to 4,000 characters."); return; }
    pendingMentionCaret.current = next.text === draft ? null : next.caret;
    if (next.text === draft) { field?.focus(); field?.setSelectionRange(next.caret, next.caret); }
    updateDraft(next.text); setDismissedMention(true); setMentionCaret(next.caret); setShowEmoji(false); setShowStickers(false);
  }
  function openMentionPicker() {
    const field = composer.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    field.focus();
    const existing = chatMentionQuery(draft, start);
    if (existing) { setMentionCaret(start); setMentionIndex(0); setDismissedMention(false); return; }
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const prefix = before && !/[\s([{]$/.test(before) ? `${before} @` : `${before}@`;
    const text = prefix + (/^[a-z0-9_.-]/i.test(after) ? ' ' : '') + after;
    if (text.length > 4000) return;
    pendingMentionCaret.current = prefix.length;
    updateDraft(text); setMentionCaret(prefix.length); setShowEmoji(false); setShowStickers(false);
  }
  function chooseSocratesQuestion(question: string) {
    const text = `@Socrates ${question}`;
    pendingMentionCaret.current = text.length;
    updateDraft(text); setMentionCaret(text.length); setDismissedMention(true); setShowEmoji(false); setShowStickers(false);
  }
  useLayoutEffect(() => {
    if (pendingMentionCaret.current === null) return;
    const caret = pendingMentionCaret.current; pendingMentionCaret.current = null;
    composer.current?.focus(); composer.current?.setSelectionRange(caret, caret);
  }, [draft]);
  useEffect(() => {
    if (!linkedId) return;
    setPinJump(undefined); setMessageSearch(""); setShowSearch(false); setShowConversations(false);
  }, [linkedId]);
  useEffect(() => {
    if (!linkedId || linkedInHistory || !activeProject?.id || preview || !/^[0-9a-f-]{36}$/i.test(linkedId)) return;
    const controller = new AbortController();
    apiJson<TeamMessage>(`/v1/projects/${activeProject.id}/team-chat/${encodeURIComponent(conversationId)}/messages/${linkedId}`, { signal: controller.signal })
      .then((message) => { if (!controller.signal.aborted) setFetchedMessage({ channel: conversationId, message }); })
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [linkedId, linkedInHistory, activeProject?.id, conversationId, preview]);
  const lastMessageId = active?.messages.at(-1)?.id;
  useLayoutEffect(() => {
    const area = scrollArea.current;
    if (area && !jumpId) area.scrollTop = area.scrollHeight;
  }, [conversationId, lastMessageId, jumpId]);
  function select(id: string) { setParams({ channel: id }); setPinJump(undefined); setShowConversations(false); setMessageSearch(""); setShowSearch(false); setError(""); setShowEmoji(false); setShowStickers(false); setDismissedMention(true); setMentionCaret(0); }
  async function attempt(action: () => void | Promise<void>) { try { await action(); setError(""); } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not save this change."); } }
  async function changePin(message: TeamMessage) {
    if (pendingPins.current.has(message.id)) return;
    pendingPins.current.add(message.id);
    setPinRequests(new Set(pendingPins.current));
    try { await attempt(() => useTeamChatStore.getState().setPin(scope, conversationId, message.id, !message.pinned)); }
    finally {
      pendingPins.current.delete(message.id);
      setPinRequests(new Set(pendingPins.current));
    }
  }
  function jumpToPin(message: TeamMessage) {
    setMessageSearch("");
    setShowSearch(false);
    if (window.matchMedia("(max-width: 1200px)").matches) setShowDetails(false);
    setPinJump({ conversationId, messageId: message.id });
  }
  function jumpToNextPin() {
    const current = pinned.findIndex((message) => message.id === selectedPinId);
    const next = pinned[current + 1] ?? pinned[0];
    if (next) jumpToPin(next);
  }
  useLayoutEffect(() => {
    const area = scrollArea.current;
    if (!area || !jumpId) return;
    const message = area.querySelector<HTMLElement>(`#${CSS.escape(`message-${jumpId}`)}`);
    if (!message) return;
    const top = message.getBoundingClientRect().top - area.getBoundingClientRect().top;
    area.scrollTop += top - 16;
    message.focus({ preventScroll: true });
  }, [pinJump, jumpId, linkedInHistory, earlierMention, messageSearch]);
  async function submitMessage(scheduledFor?: string) {
    if (!active || sendInFlight.current || fileBusy || !draft.trim() && !attachment) return;
    sendInFlight.current = true; setSending(true);
    try { await useTeamChatStore.getState().send(scope, conversationId, draft, attachment, actor, scheduledFor); if (!scheduledFor) setPinJump(undefined); updateDraft(""); setAttachments((current) => ({ ...current, [conversationId]: undefined })); setShowEmoji(false); setShowStickers(false); setError(""); composer.current?.focus(); }
    finally { sendInFlight.current = false; setSending(false); }
  }
  function send() { void attempt(() => submitMessage()); }
  function attach(file: File) {
    try { chatFileMetadata(file.name, file.size, file.type); setError(""); setMediaDraft({ file, target: conversationId }); }
    catch (caught) { setError((caught as Error).message); }
  }
  const lastRead = useRef("");
  useEffect(() => {
    const read = () => {
      const key = `${scope}:${conversationId}:${lastMessageId}`;
      if (preview || !lastMessageId || document.visibilityState !== "visible" || lastRead.current === key) return;
      lastRead.current = key;
      void useTeamChatStore.getState().markRead(scope, conversationId, lastMessageId).catch(() => { if (lastRead.current === key) lastRead.current = ""; });
    };
    read(); document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [scope, conversationId, lastMessageId, preview]);
  function renderMessage(message: TeamMessage) {
    return <article id={`message-${message.id}`} tabIndex={-1} className={`pg-chat-message ${message.sender === actor ? "is-own" : ""} ${message.id === jumpId ? "is-pin-target" : ""}`} key={message.id}>
      <PersonAvatar person={message.sender} name={authorName(message.sender)} />
      <div className="pg-message-content"><header><strong>{message.sender === actor ? "You" : authorName(message.sender)}</strong><time dateTime={message.createdAt}>{time(message.createdAt)}</time>{message.pinned && <span><Pin size={10} />Pinned</span>}</header><div className={`pg-message-bubble ${message.attachment?.stickerId && !message.text.trim() ? "is-sticker-only" : ""}`}>{message.text && <p><ChatMentionText text={message.text} people={chatPeople} /></p>}{message.attachment && <ChatAttachmentView scope={scope} conversationId={conversationId} attachment={message.attachment} />}</div><div className="pg-message-bottom">{Object.entries(message.reactions).filter(([, people]) => people.length > 0).map(([emoji, people]) => <button key={emoji} className={`pg-reaction ${people.includes(actor) ? "is-reacted" : ""}`} aria-label={`${people.includes(actor) ? "Remove" : "Add"} ${emoji} reaction`} aria-pressed={people.includes(actor)} onClick={() => attempt(() => useTeamChatStore.getState().toggleReaction(scope, conversationId, message.id, emoji, actor))}>{emoji}<span>{people.length}</span></button>)}{message.sender === actor && <small><Check size={11} />{preview ? "Saved locally" : "Saved"}</small>}</div></div>
      <div className="pg-message-actions"><button aria-label={`React to ${authorName(message.sender)}’s message`} title="React with thumbs up" onClick={() => attempt(() => useTeamChatStore.getState().toggleReaction(scope, conversationId, message.id, "👍", actor))}><Smile size={14} /></button>
        <button type="button" aria-label={message.pinned ? "Unpin message" : "Pin message"} title={message.pinned ? "Unpin message" : "Pin message"} aria-pressed={message.pinned} disabled={pinRequests.has(message.id)} onClick={() => void changePin(message)}>{message.pinned ? <PinOff size={14} /> : <Pin size={14} />}</button>
      </div>
    </article>;
  }
  return <div className={`pg-chat-page ${showConversations ? "show-conversations" : ""} ${showDetails ? "show-details" : ""}`}>
    <aside className="pg-chat-conversations" aria-label="Team conversations"><header><div><h1>Team chat<span>.</span></h1></div><button className="pg-chat-add" onClick={() => { setChannelError(""); createDialog.current?.showModal(); }} aria-label="Create a channel"><Plus size={18} /></button><button className="pg-chat-close-list pg-icon-button" aria-label="Close conversation list" onClick={() => setShowConversations(false)}><X size={18} /></button></header><label className="pg-chat-search"><Search size={15} /><input aria-label="Search conversations" placeholder="Find a conversation" value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} /></label><div className="pg-conversation-scroll">{["direct", "channel"].map((kind) => <Fragment key={kind}><div className="pg-chat-list-heading"><span>{kind === "direct" ? "Direct messages" : "Channels"}</span></div>{filtered.filter((conversation) => kind === "direct" ? conversation.kind !== "channel" : conversation.kind === "channel").map((conversation) => <button key={conversation.id} className={`pg-conversation ${active?.id === conversation.id ? "is-active" : ""}`} onClick={() => select(conversation.id)} aria-current={active?.id === conversation.id ? "true" : undefined}><ChatAvatar conversation={conversation} /><span className="pg-conversation-copy"><strong>{conversation.name}</strong><small>{conversation.messages.at(-1)?.text || (conversation.messages.at(-1)?.attachment ? attachmentSummary(conversation.messages.at(-1)!.attachment!) : conversation.kind === "group" ? "All three founders" : conversation.kind === "channel" ? conversation.description : "Direct message")}</small></span>{!!conversation.unreadCount && <span className="pg-chat-unread" aria-label={`${conversation.unreadCount} unread messages`}>{conversation.unreadCount}</span>}</button>)}</Fragment>)}{!filtered.length && <p className="pg-chat-empty-list">No matching conversations.</p>}</div></aside>
    <section className="pg-chat-thread" aria-label={active ? `Conversation ${active.name}` : "Conversation"}><header className="pg-thread-header"><button className="pg-chat-mobile-back pg-icon-button" aria-label="Show conversations" onClick={() => setShowConversations(true)}><ArrowLeft size={18} /></button>{active && <ChatAvatar conversation={active} large />}<div><h2>{active?.name ?? "Team chat"}<ChevronDown size={13} /></h2><p>{active?.kind === "direct" ? preview ? "Direct message · Local preview" : "Direct message" : `${active?.members.length ?? 0} members`}</p></div><div className="pg-thread-actions">
      <button type="button" className="pg-icon-button pg-chat-pins-button" aria-label={pinned.length > 1 ? "Jump to next pinned message" : "Jump to pinned message"} title={pinned.length > 1 ? "Jump to next pinned message" : pinned.length ? "Jump to pinned message" : "No pinned messages"} disabled={!pinned.length} onClick={jumpToNextPin}>
        <Pin size={17} />{pinned.length > 0 && <span aria-hidden="true">{pinned.length}</span>}
      </button>
      <button className="pg-icon-button" aria-label="Search messages" aria-expanded={showSearch} onClick={() => { setShowSearch((value) => !value); setMessageSearch(""); }}><Search size={18} /></button><button className={`pg-icon-button ${showDetails ? "is-active" : ""}`} aria-label="Conversation details" aria-expanded={showDetails} onClick={() => setShowDetails((value) => !value)}><Info size={18} /></button></div></header>
      {showSearch && <div className="pg-message-search"><Search size={16} /><input autoFocus aria-label="Search in this conversation" placeholder="Search in this conversation..." value={messageSearch} onChange={(event) => setMessageSearch(event.target.value)} /><span>{displayedMessages.length} results</span><button className="pg-icon-button" onClick={() => { setShowSearch(false); setMessageSearch(""); }} aria-label="Close message search"><X size={15} /></button></div>}
      <div className="pg-chat-scroll" ref={scrollArea}><div className="pg-chat-messages" role="log" aria-label="Messages" aria-relevant="additions">
        {earlierMention && earlierMention.id !== earlierPin?.id && <div className="pg-chat-earlier-pin"><p>Earlier mention · {dayLabel(earlierMention.createdAt)}</p>{renderMessage(earlierMention)}</div>}
        {earlierPin && <div className="pg-chat-earlier-pin"><p>Earlier pinned message · {dayLabel(earlierPin.createdAt)}</p>{renderMessage(earlierPin)}</div>}
        {displayedMessages.map((message, index) => <Fragment key={message.id}>{(index === 0 || dayLabel(message.createdAt) !== dayLabel(displayedMessages[index - 1].createdAt)) && <div className="pg-message-date"><span>{dayLabel(message.createdAt)}</span></div>}{renderMessage(message)}{(message.socratesReply || playgroundChatAnswer(message.text) || socratesMentionRanges(message.text).length > 0) && <SocratesChatResponse reply={message.socratesReply ?? playgroundChatAnswer(message.text)} answer={message.socratesAnswer} failed={message.socratesFailed} connected={ai?.available} />}</Fragment>)}{!displayedMessages.length && <div className="pg-empty-thread"><MessageCircle size={24} /><p>{messageSearch ? "No messages match your search." : "Start with a hello."}</p></div>}</div></div>
      <div className="pg-chat-composer-wrap">{!!active?.scheduledMessages?.length && <details className="pg-scheduled-list"><summary><Clock size={14} />Scheduled · {active.scheduledMessages.length}</summary>{active.scheduledMessages.map((message) => <div key={message.id}><span><strong>{message.text || message.attachment?.name}</strong><time dateTime={message.scheduledFor}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(message.scheduledFor!))}</time></span><button type="button" onClick={() => void attempt(() => useTeamChatStore.getState().cancelScheduled(scope, conversationId, message.id))}>Cancel</button></div>)}</details>}{(error || connectionError) && <p className="pg-chat-error" role="alert">{error || connectionError}</p>}<form className="pg-chat-composer" onSubmit={(event) => { event.preventDefault(); send(); }}>{mentionOptions.length > 0 && <ChatMentionPicker options={mentionOptions} selected={activeOption} onSelect={chooseMention} connected={ai?.available} />}{hasSocratesMention && <SocratesComposerStatus onQuestion={chooseSocratesQuestion} disabled={sending} />}{attachment && <div className="pg-pending-attachment">{attachment.stickerId ? <ChatSticker id={attachment.stickerId} compact /> : <FileText size={16} />}<span>{attachment.name}</span><button type="button" aria-label="Remove attachment" onClick={() => setAttachments((current) => ({ ...current, [conversationId]: undefined }))}><X size={14} /></button></div>}<label className="sr-only" htmlFor="team-message">Message {active?.name ?? "team"}</label>
        <ChatMentionDraft
          editorRef={composer}
          people={chatPeople}
          disabled={sending}
          id="team-message"
          placeholder={`Message ${active?.kind === "channel" ? "# " : ""}${active?.name ?? "team"}...`}
          value={draft}
          maxLength={4000}
          rows={2}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={mentionOptions.length > 0}
          aria-controls={mentionOptions.length ? "chat-mention-options" : undefined}
          aria-activedescendant={mentionOptions.length ? "chat-mention-option-" + activeOption : undefined}
          onBlur={() => setDismissedMention(true)}
          onClick={(event) => { setMentionCaret(event.currentTarget.selectionStart); setDismissedMention(false); }}
          onChange={(event) => { updateDraft(event.target.value); setMentionCaret(event.target.selectionStart); }}
          onKeyUp={(event) => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
              setMentionCaret(event.currentTarget.selectionStart);
              setDismissedMention(false);
            }
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (mentionOptions.length) {
              if (["Enter", "Tab"].includes(event.key) && !event.shiftKey) {
                event.preventDefault();
                chooseMention(mentionOptions[activeOption].handle);
                return;
              }
              if (["ArrowDown", "ArrowUp"].includes(event.key)) {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                setMentionIndex((activeOption + step + mentionOptions.length) % mentionOptions.length);
                return;
              }
              if (event.key === "Escape") {
                event.preventDefault();
                setDismissedMention(true);
                return;
              }
            }
            if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); }
          }}
        />
        <footer><div className="pg-composer-tools"><button type="button" className={`pg-icon-button pg-socrates-mention-button ${hasSocratesMention ? "is-active" : ""}`} aria-label="Mention someone" title="Mention someone" disabled={sending} onMouseDown={(event) => event.preventDefault()} onClick={openMentionPicker}><AtSign size={18} /></button><button type="button" className="pg-icon-button" aria-label="Attach a file" disabled={fileBusy || sending} onClick={() => fileInput.current?.click()}><Paperclip size={18} /></button><div className="pg-emoji-wrap"><button className="pg-icon-button" type="button" aria-label="Add emoji" aria-expanded={showEmoji} onClick={() => { setShowEmoji((value) => !value); setShowStickers(false); }}><Smile size={18} /></button>{showEmoji && <div className="pg-emoji-picker">{EMOJIS.map((emoji) => <button key={emoji} type="button" aria-label={`Insert ${emoji}`} onClick={() => { updateDraft(draft + emoji); setShowEmoji(false); setShowStickers(false); composer.current?.focus(); }}>{emoji}</button>)}</div>}</div><button type="button" className="pg-icon-button" aria-label="Add sticker" title="Add sticker" aria-haspopup="dialog" aria-expanded={showStickers} disabled={sending || fileBusy} onClick={() => { setShowEmoji(false); setShowStickers(true); }}><Sticker size={18} /></button><button type="button" className="pg-icon-button" aria-label="Schedule message" title="Schedule message" disabled={preview || sending || fileBusy || !draft.trim() && !attachment} onClick={() => setScheduleOpen(true)}><Clock size={18} /></button></div><button type="submit" className="pg-send-message" disabled={!active || sending || fileBusy || !draft.trim() && !attachment} aria-label="Send message"><span>Send</span><Send size={16} /></button></footer></form><input ref={fileInput} type="file" accept={CHAT_ACCEPT} hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void attach(file); event.target.value = ""; }} /></div>
    </section>
    <aside className="pg-chat-details" aria-label="Conversation details"><header><h3>In this conversation</h3><button className="pg-icon-button" aria-label="Close conversation details" onClick={() => setShowDetails(false)}><X size={17} /></button></header><div className="pg-chat-about">{active && <ChatAvatar conversation={active} large />}<h3>{active?.name}</h3>{active?.description && <p>{active.description}</p>}<span className="pg-local-pill">{preview ? "Local preview" : "Shared workspace"}</span></div><section id="pg-chat-pins" aria-labelledby="pg-chat-pins-title">
      <h4 id="pg-chat-pins-title"><Pin size={13} />Pinned messages <span>{pinned.length}</span></h4>
      {pinned.length ? <ul className="pg-chat-pin-list">{pinned.map((message) => <li key={message.id}>
        <button type="button" className="pg-pinned-message" aria-current={message.id === selectedPinId ? "true" : undefined} onClick={() => jumpToPin(message)}>
          <span>{message.sender === actor ? "You" : authorName(message.sender)}</span>
          <p>{message.text || attachmentSummary(message.attachment)}</p><ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </li>)}</ul> : <p className="pg-no-pins">Use the pin on a message to keep it here.</p>}
    </section><section><h4>Members <span>{active?.members.length}</span></h4>{active?.members.map((person) => <div className="pg-chat-member" key={person}><PersonAvatar person={person} name={authorName(person)} small /><div><strong>{person === actor ? "You" : authorName(person)}</strong><small>{FOUNDERS.find((founder) => founder.id === person)?.role ?? "Workspace member"}</small></div></div>)}</section><section className="pg-chat-context"><h4>Shared workspace</h4><Link to="/tasks"><ListChecks size={16} /><span>Team tasks</span><ArrowUpRight size={13} /></Link><Link to="/memory"><FileText size={16} /><span>Company Memory</span><ArrowUpRight size={13} /></Link></section></aside>
    {mediaDraft && <MediaDraftDialog key={mediaDraft.target + mediaDraft.file.name} initialFile={mediaDraft.file} scope={scope} conversationId={mediaDraft.target} preview={preview} onClose={() => setMediaDraft(null)} onAttached={(value) => { setAttachments((current) => ({ ...current, [mediaDraft.target]: value })); setMediaDraft(null); }} />}
    {showStickers && <Suspense fallback={null}><StickerPicker open={showStickers} onClose={() => setShowStickers(false)} onSelect={(id) => { setAttachments((current) => ({ ...current, [conversationId]: stickerAttachment(id) })); setError(""); requestAnimationFrame(() => composer.current?.focus()); }} /></Suspense>}
    {scheduleOpen && <ScheduleMessageDialog onClose={() => setScheduleOpen(false)} onSchedule={(instant) => submitMessage(instant)} />}
    <dialog ref={createDialog} className="hq-dialog pg-create-channel" aria-labelledby="create-channel-title" onCancel={() => setChannelError("")}><form onSubmit={async (event) => { event.preventDefault(); try { const id = await useTeamChatStore.getState().createChannel(scope, channelName, channelDescription); select(id); setChannelName(""); setChannelDescription(""); createDialog.current?.close(); } catch (failure) { setChannelError((failure as Error).message); } }}><header><h2 id="create-channel-title">Create a channel</h2><button type="button" className="pg-icon-button" aria-label="Close create channel" onClick={() => createDialog.current?.close()}><X size={18} /></button></header><p className="pg-channel-dialog-note">Give a conversation its own place in your workspace.</p><label>Channel name<input required maxLength={32} placeholder="e.g. design-feedback" value={channelName} onChange={(event) => setChannelName(event.target.value)} autoComplete="off" /></label><label>Description<textarea maxLength={240} rows={3} placeholder="What will this channel be used for?" value={channelDescription} onChange={(event) => setChannelDescription(event.target.value)} /></label>{channelError && <p className="pg-chat-error" role="alert">{channelError}</p>}<footer><span>{preview ? "Saved in this browser" : "Shared with your team"}</span><button type="submit" className="workspace-button workspace-primary"><Plus size={15} />Create channel</button></footer></form></dialog>
  </div>;
}
