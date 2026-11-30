import { CalendarDays, PackageOpen, Target, UsersRound } from 'lucide-react';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { useAuth } from '../../context/AuthContext';
import type { TeamConversation } from './store';

export function ChatAvatar({ conversation, large = false }: { conversation: Pick<TeamConversation, 'id' | 'kind' | 'members'>; large?: boolean }) {
  const { user } = useAuth();
  const actor = user?.founderId ?? user?.id;
  if (conversation.kind === 'direct') return <FounderAvatar person={conversation.members[0]} className={`pg-chat-avatar ${large ? 'is-large' : ''}`} size={large ? 42 : 36} decorative />;
  const otherMembers = conversation.members.filter((member) => member !== actor).slice(0, 2);
  if (conversation.kind === 'group' && otherMembers.length) return <span className={`pg-chat-avatar is-group-stack ${large ? 'is-large' : ''}`} aria-hidden="true">{otherMembers.map((member) => <FounderAvatar key={member} person={member} size={large ? 34 : 28} decorative />)}</span>;
  const Icon = conversation.kind === 'group' ? UsersRound : conversation.id === 'general' ? Target : conversation.id === 'product' ? PackageOpen : conversation.id === 'engineering' ? CalendarDays : UsersRound;
  return <span className={`pg-chat-avatar is-${conversation.kind} ${large ? 'is-large' : ''}`} data-channel={conversation.id} aria-hidden="true"><Icon size={large ? 23 : 19} strokeWidth={1.7} /></span>;
}
