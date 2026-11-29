import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Check, ChevronDown, FileText, Hash, Info, ListChecks, LockKeyhole, MessageCircle, Paperclip, Pin, Plus, Search, Send, Smile, Users, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { FOUNDERS } from "../features/company/types";
import { useTeamChat, useTeamChatStore, type ChatAttachment, type TeamMessage } from "../features/team-chat/store";
import { useLocalProfiles } from "../features/accounts/localAccounts";
import { useAuth } from "../context/AuthContext";
import { FounderAvatar, findFounder } from "../components/ui/FounderAvatar";
import "../styles/team-chat.css";

function PersonAvatar({ person, name, small = false }: { person: string; name?: string; small?: boolean }) {
  const founder = findFounder(person) ?? (name ? findFounder(name) : undefined);
  if (founder) return <FounderAvatar person={founder.id} className={`pg-person-avatar ${small ? "is-small" : ""}`} decorative />;
  return <span className={`pg-person-avatar ${small ? "is-small" : ""}`} data-person={person} aria-hidden="true">{(name ?? FOUNDERS.find((founder) => founder.id === person)?.name ?? "You").split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>;
}
const EMOJIS = ["👍", "❤️", "🙌", "🎉", "👀", "✅"];
const time = (value: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
const dayLabel = (value: string) => new Date(value).toDateString() === new Date().toDateString() ? "Today" : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));

export function TeamChatPage() {
  const { scope, conversations, preview, error: connectionError } = useTeamChat();
  const { user } = useAuth();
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
  const [fileBusy, setFileBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const sendInFlight = useRef(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [channelName, setChannelName] = useState("");
  const [channelDescription, setChannelDescription] = useState("");
  const [channelError, setChannelError] = useState("");
  const createDialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const conversationId = active?.id ?? "general";
  const draft = drafts[conversationId] ?? "";
  const attachment = attachments[conversationId];
  const filtered = conversations.filter((conversation) => conversation.name.toLowerCase().includes(conversationSearch.toLowerCase()));
  const displayedMessages = active?.messages.filter((message) => `${message.text} ${message.sender}`.toLowerCase().includes(messageSearch.toLowerCase())) ?? [];
  const pinned = active?.messages.filter((message) => message.pinned) ?? [];
  const authorName = (sender: string) => sender === "you" ? "Local preview" : profiles.find((profile) => profile.id === sender)?.displayName ?? FOUNDERS.find((founder) => founder.id === sender)?.name ?? sender;
  const draftKey = `playground-team-drafts-v1:${scope}:${actor}`;
  useEffect(() => {
    try { const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? "{}"); setDrafts(saved && typeof saved === "object" ? Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === "string")) : {}); } catch { setDrafts({}); }
    setAttachments({});
  }, [draftKey]);
  function updateDraft(text: string) {
    setDrafts((current) => {
      const next = { ...current, [conversationId]: text };
      try { sessionStorage.setItem(draftKey, JSON.stringify(next)); } catch { /* The current draft remains editable. */ }
      return next;
    });
  }
  useEffect(() => { if (scrollArea.current) scrollArea.current.scrollTop = scrollArea.current.scrollHeight; }, [conversationId, active?.messages.length]);
  function select(id: string) { setParams({ channel: id }); setShowConversations(false); setMessageSearch(""); setShowSearch(false); setError(""); setShowEmoji(false); }
  async function attempt(action: () => void | Promise<void>) { try { await action(); setError(""); } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not save this change."); } }
  function send() {
    if (!active || sendInFlight.current || fileBusy || !draft.trim() && !attachment) return;
    sendInFlight.current = true; setSending(true);
    void attempt(async () => { try { await useTeamChatStore.getState().send(scope, conversationId, draft, attachment, actor); updateDraft(""); setAttachments((current) => ({ ...current, [conversationId]: undefined })); setShowEmoji(false); composer.current?.focus(); } finally { sendInFlight.current = false; setSending(false); } });
  }
  async function attach(file: File) {
    const target = conversationId; setError("");
    if (file.size > 1_000_000) { setError("Choose a file smaller than 1 MB."); return; }
    setFileBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("This file could not be read.")); reader.readAsDataURL(file); });
      setAttachments((current) => ({ ...current, [target]: { name: file.name, size: file.size, dataUrl } }));
    } catch (failure) { setError((failure as Error).message); } finally { setFileBusy(false); }
  }
  function renderMessage(message: TeamMessage) {
    return <article id={`message-${message.id}`} className={`pg-chat-message ${message.sender === actor ? "is-own" : ""}`} key={message.id}>
      <PersonAvatar person={message.sender} name={authorName(message.sender)} />
      <div className="pg-message-content"><header><strong>{message.sender === actor ? "You" : authorName(message.sender)}</strong><time dateTime={message.createdAt}>{time(message.createdAt)}</time>{message.pinned && <span><Pin size={10} />Pinned</span>}</header><div className="pg-message-bubble">{message.text && <p>{message.text}</p>}{message.attachment && <a className="pg-chat-attachment" href={message.attachment.dataUrl} download={message.attachment.name}><FileText size={22} /><span>{message.attachment.name}<small>{Math.max(1, Math.round(message.attachment.size / 1024))} KB · {preview ? "Saved locally" : "Shared file"}</small></span><ArrowDownToLine size={16} /></a>}</div><div className="pg-message-bottom">{Object.entries(message.reactions).filter(([, people]) => people.length > 0).map(([emoji, people]) => <button key={emoji} className={`pg-reaction ${people.includes(actor) ? "is-reacted" : ""}`} aria-label={`${people.includes(actor) ? "Remove" : "Add"} ${emoji} reaction`} aria-pressed={people.includes(actor)} onClick={() => attempt(() => useTeamChatStore.getState().toggleReaction(scope, conversationId, message.id, emoji, actor))}>{emoji}<span>{people.length}</span></button>)}{message.sender === actor && <small><Check size={11} />{preview ? "Saved locally" : "Saved"}</small>}</div></div>
      <div className="pg-message-actions"><button aria-label={`React to ${authorName(message.sender)}’s message`} title="React with thumbs up" onClick={() => attempt(() => useTeamChatStore.getState().toggleReaction(scope, conversationId, message.id, "👍", actor))}><Smile size={14} /></button><button aria-label={message.pinned ? "Unpin message" : "Pin message"} title={message.pinned ? "Unpin message" : "Pin message"} aria-pressed={message.pinned} onClick={() => attempt(() => useTeamChatStore.getState().togglePin(scope, conversationId, message.id))}><Pin size={14} /></button></div>
    </article>;
  }
  return <div className={`pg-chat-page ${showConversations ? "show-conversations" : ""} ${showDetails ? "show-details" : ""}`}>
    <aside className="pg-chat-conversations" aria-label="Team conversations"><header><div><span className="pg-section-kicker">Keep the conversation going</span><h1>Team chat<span>.</span></h1></div><button className="pg-chat-add" onClick={() => { setChannelError(""); createDialog.current?.showModal(); }} aria-label="Create a channel"><Plus size={18} /></button><button className="pg-chat-close-list pg-icon-button" aria-label="Close conversation list" onClick={() => setShowConversations(false)}><X size={18} /></button></header><label className="pg-chat-search"><Search size={15} /><input aria-label="Search conversations" placeholder="Find a conversation" value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} /></label><div className="pg-conversation-scroll"><div className="pg-chat-list-heading"><span>Channels</span><span>{conversations.filter((conversation) => conversation.kind === "channel").length}</span></div>{filtered.filter((conversation) => conversation.kind === "channel").map((conversation) => <button key={conversation.id} className={`pg-conversation ${active?.id === conversation.id ? "is-active" : ""}`} onClick={() => select(conversation.id)} aria-current={active?.id === conversation.id ? "true" : undefined}><span className="pg-channel-avatar"><Hash size={18} /></span><span><strong>{conversation.name}</strong><small>{conversation.messages.at(-1)?.text || "Start the conversation"}</small></span></button>)}<div className="pg-chat-list-heading"><span>Direct messages</span><Users size={13} /></div>{filtered.filter((conversation) => conversation.kind === "direct").map((conversation) => <button key={conversation.id} className={`pg-conversation ${active?.id === conversation.id ? "is-active" : ""}`} onClick={() => select(conversation.id)} aria-current={active?.id === conversation.id ? "true" : undefined}><PersonAvatar person={conversation.members[0]} /><span><strong>{conversation.name}</strong><small>{conversation.messages.at(-1)?.text || FOUNDERS.find((founder) => founder.id === conversation.members[0])?.role}</small></span></button>)}{!filtered.length && <p className="pg-chat-empty-list">No matching conversations.</p>}</div><div className="pg-chat-local-note"><LockKeyhole size={17} /><p><strong>Your team, in one place.</strong><span>{preview ? "Local chat preview. Messages stay in this browser." : "Team conversations sync through your workspace."}</span></p></div></aside>
    <section className="pg-chat-thread" aria-label={active ? `Conversation ${active.name}` : "Conversation"}><header className="pg-thread-header"><button className="pg-chat-mobile-back pg-icon-button" aria-label="Show conversations" onClick={() => setShowConversations(true)}><ArrowLeft size={18} /></button><span className="pg-thread-avatar">{active?.kind === "direct" ? <MessageCircle size={21} /> : <Hash size={24} />}</span><div><h2>{active?.name ?? "Team chat"}<ChevronDown size={13} /></h2><p>{active?.kind === "direct" ? preview ? "Direct message · Local preview" : "Direct message" : `${active?.members.length ?? 0} members · Company conversations`}</p></div><div className="pg-thread-actions"><button className="pg-icon-button" aria-label="Search messages" aria-expanded={showSearch} onClick={() => { setShowSearch((value) => !value); setMessageSearch(""); }}><Search size={18} /></button><button className={`pg-icon-button ${showDetails ? "is-active" : ""}`} aria-label="Conversation details" aria-expanded={showDetails} onClick={() => setShowDetails((value) => !value)}><Info size={18} /></button></div></header>
      {showSearch && <div className="pg-message-search"><Search size={16} /><input autoFocus aria-label="Search in this conversation" placeholder="Search in this conversation..." value={messageSearch} onChange={(event) => setMessageSearch(event.target.value)} /><span>{displayedMessages.length} results</span><button className="pg-icon-button" onClick={() => { setShowSearch(false); setMessageSearch(""); }} aria-label="Close message search"><X size={15} /></button></div>}
      <div className="pg-chat-scroll" ref={scrollArea}><div className="pg-thread-intro"><span><Hash size={25} /></span><h3>{active?.kind === "direct" ? `Your conversation with ${active.name}.` : `The ${active?.name ?? "team"} conversation.`}</h3><p>{active?.description}</p></div><div className="pg-chat-messages" role="log" aria-label="Messages" aria-relevant="additions">{displayedMessages.map((message, index) => <Fragment key={message.id}>{(index === 0 || dayLabel(message.createdAt) !== dayLabel(displayedMessages[index - 1].createdAt)) && <div className="pg-message-date"><span>{dayLabel(message.createdAt)}</span></div>}{renderMessage(message)}</Fragment>)}{!displayedMessages.length && <div className="pg-empty-thread"><MessageCircle size={24} /><p>{messageSearch ? "No messages match your search." : "Start with a hello."}</p><span>{messageSearch ? "Try a different word or name." : "Your first message will appear here."}</span></div>}</div></div>
      <div className="pg-chat-composer-wrap">{(error || connectionError) && <p className="pg-chat-error" role="alert">{error || connectionError}</p>}<form className="pg-chat-composer" onSubmit={(event) => { event.preventDefault(); send(); }}>{attachment && <div className="pg-pending-attachment"><FileText size={16} /><span>{attachment.name}</span><button type="button" aria-label="Remove attachment" onClick={() => setAttachments((current) => ({ ...current, [conversationId]: undefined }))}><X size={14} /></button></div>}<label className="sr-only" htmlFor="team-message">Message {active?.name ?? "team"}</label><textarea disabled={sending} ref={composer} id="team-message" placeholder={`Message ${active?.kind === "channel" ? "# " : ""}${active?.name ?? "team"}...`} value={draft} maxLength={4000} rows={2} onChange={(event) => updateDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} /><footer><div className="pg-composer-tools"><button type="button" className="pg-icon-button" aria-label="Attach a file" disabled={fileBusy || sending} onClick={() => fileInput.current?.click()}><Paperclip size={18} /></button><div className="pg-emoji-wrap"><button className="pg-icon-button" type="button" aria-label="Add emoji" aria-expanded={showEmoji} onClick={() => setShowEmoji((value) => !value)}><Smile size={18} /></button>{showEmoji && <div className="pg-emoji-picker">{EMOJIS.map((emoji) => <button key={emoji} type="button" aria-label={`Insert ${emoji}`} onClick={() => { updateDraft(draft + emoji); setShowEmoji(false); composer.current?.focus(); }}>{emoji}</button>)}</div>}</div><span>{fileBusy ? "Reading file…" : "Shift + Enter for a new line"}</span></div><button type="submit" className="pg-send-message" disabled={!active || sending || fileBusy || !draft.trim() && !attachment} aria-label="Send message"><span>Send</span><Send size={16} /></button></footer></form><input ref={fileInput} type="file" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void attach(file); event.target.value = ""; }} /><p className="pg-chat-delivery"><LockKeyhole size={10} />{preview ? "Saved on this device. Messages aren’t delivered to teammates yet." : "Messages are shared with conversation members."}</p></div>
    </section>
    <aside className="pg-chat-details" aria-label="Conversation details"><header><h3>In this conversation</h3><button className="pg-icon-button" aria-label="Close conversation details" onClick={() => setShowDetails(false)}><X size={17} /></button></header><div className="pg-chat-about"><span className="pg-about-icon">{active?.kind === "channel" ? <Hash size={29} /> : <MessageCircle size={27} />}</span><h3>{active?.name}</h3><p>{active?.description}</p><span className="pg-local-pill">{preview ? "Local preview" : "Shared workspace"}</span></div><section><h4>Members <span>{active?.members.length}</span></h4>{active?.members.map((person) => <div className="pg-chat-member" key={person}><PersonAvatar person={person} name={authorName(person)} small /><div><strong>{person === actor ? "You" : authorName(person)}</strong><small>{FOUNDERS.find((founder) => founder.id === person)?.role ?? "Workspace member"}</small></div></div>)}</section><section><h4><Pin size={13} />Pinned messages <span>{pinned.length}</span></h4>{pinned.length ? pinned.map((message) => <button key={message.id} className="pg-pinned-message" onClick={() => { setMessageSearch(""); requestAnimationFrame(() => document.getElementById(`message-${message.id}`)?.scrollIntoView({ block: "center", behavior: "auto" })); }}><span>{authorName(message.sender)}</span><p>{message.text || message.attachment?.name}</p><ArrowUpRight size={12} /></button>) : <p className="pg-no-pins">Pin a message to keep it close.</p>}</section><section className="pg-chat-context"><h4>Shared workspace</h4><Link to="/tasks"><ListChecks size={16} /><span>Team tasks</span><ArrowUpRight size={13} /></Link><Link to="/memory"><FileText size={16} /><span>Company Memory</span><ArrowUpRight size={13} /></Link></section></aside>
    <dialog ref={createDialog} className="hq-dialog pg-create-channel" aria-labelledby="create-channel-title" onCancel={() => setChannelError("")}><form onSubmit={async (event) => { event.preventDefault(); try { const id = await useTeamChatStore.getState().createChannel(scope, channelName, channelDescription); select(id); setChannelName(""); setChannelDescription(""); createDialog.current?.close(); } catch (failure) { setChannelError((failure as Error).message); } }}><header><h2 id="create-channel-title">Create a channel</h2><button type="button" className="pg-icon-button" aria-label="Close create channel" onClick={() => createDialog.current?.close()}><X size={18} /></button></header><p className="pg-channel-dialog-note">Give a conversation its own place in your workspace.</p><label>Channel name<input required maxLength={32} placeholder="e.g. design-feedback" value={channelName} onChange={(event) => setChannelName(event.target.value)} autoComplete="off" /></label><label>Description<textarea maxLength={240} rows={3} placeholder="What will this channel be used for?" value={channelDescription} onChange={(event) => setChannelDescription(event.target.value)} /></label>{channelError && <p className="pg-chat-error" role="alert">{channelError}</p>}<footer><span>{preview ? "Saved in this browser" : "Shared with your team"}</span><button type="submit" className="workspace-button workspace-primary"><Plus size={15} />Create channel</button></footer></form></dialog>
  </div>;
}
