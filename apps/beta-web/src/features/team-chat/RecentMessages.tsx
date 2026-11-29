import { Link } from 'react-router-dom';
import { ArrowUpRight, MessagesSquare } from 'lucide-react';
import { useTeamChat, chatPersonName } from './store';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { useLocalProfiles } from '../accounts/localAccounts';
import { attachmentSummary } from '../../../../../shared/chat-media';
import './recent-messages.css';

export function RecentMessages() {
  const { conversations, unreadCount, error } = useTeamChat();
  const profiles = useLocalProfiles((state) => state.profiles);
  const recent = conversations.flatMap((conversation) => { const message = conversation.messages.at(-1); return message ? [{ conversation, message }] : []; }).sort((a, b) => Date.parse(b.message.createdAt) - Date.parse(a.message.createdAt)).slice(0, 4);
  return <section className="pg-recent-messages" aria-labelledby="recent-messages-title"><header><div><MessagesSquare size={18} /><h2 id="recent-messages-title">Recent messages</h2>{unreadCount > 0 && <span>{unreadCount} unread</span>}</div><Link to="/team-chat">Open chat<ArrowUpRight size={14} /></Link></header>{error ? <p role="status">{error}</p> : recent.length ? <div className="pg-recent-message-grid">{recent.map(({ conversation, message }) => <Link key={conversation.id} to={`/team-chat?channel=${encodeURIComponent(conversation.id)}`} className={conversation.unreadCount ? 'is-unread' : ''}><FounderAvatar person={message.sender} size={33} decorative /><div><strong>{conversation.name}{!!conversation.unreadCount && <i aria-label={`${conversation.unreadCount} unread messages`} />}</strong><p>{message.text || (message.attachment ? attachmentSummary(message.attachment) : '')}</p><small>{chatPersonName(message.sender, profiles.find((person) => person.id === message.sender)?.displayName)} · {new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(message.createdAt))}</small></div></Link>)}</div> : <p>No messages yet. <Link to="/team-chat">Start a conversation</Link></p>}</section>;
}
