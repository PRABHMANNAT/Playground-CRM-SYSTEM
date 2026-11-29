import { CalendarDays, PackageOpen, Target, UsersRound } from 'lucide-react';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import type { TeamConversation } from './store';

export function ChatAvatar({ conversation, large = false }: { conversation: Pick<TeamConversation, 'id' | 'kind' | 'members'>; large?: boolean }) {
  if (conversation.kind === 'direct') return <FounderAvatar person={conversation.members[0]} className={`pg-chat-avatar ${large ? 'is-large' : ''}`} size={large ? 42 : 36} decorative />;
  const Icon = conversation.kind === 'group' ? UsersRound : conversation.id === 'general' ? Target : conversation.id === 'product' ? PackageOpen : conversation.id === 'engineering' ? CalendarDays : UsersRound;
  return <span className={`pg-chat-avatar is-${conversation.kind} ${large ? 'is-large' : ''}`} data-channel={conversation.id} aria-hidden="true"><Icon size={large ? 23 : 19} strokeWidth={1.7} /></span>;
}
