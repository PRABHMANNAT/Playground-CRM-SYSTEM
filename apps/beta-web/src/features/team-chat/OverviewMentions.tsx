import { ArrowUpRight, AtSign } from 'lucide-react';
import { Link } from 'react-router-dom';
import { chatMentionPath } from '../../../../../shared/chat-mentions';
import { useTeamChat } from './store';

export function OverviewMentions() {
  const { mentions } = useTeamChat();
  if (!mentions.length) return null;
  return <section className="pg-overview-mentions" aria-label="Unread mentions">
    <header><AtSign size={16} /><h2>Mentions</h2><span>{mentions.length}</span></header>
    {mentions.slice(0, 3).map((mention) => <Link key={mention.id} to={chatMentionPath(mention)}>
      <strong>{mention.sender}</strong><span>{mention.text}</span><ArrowUpRight size={14} aria-hidden="true" />
    </Link>)}
  </section>;
}
