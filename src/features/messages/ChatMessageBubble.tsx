import { ShieldCheck } from 'lucide-react';
import { formatDateTime } from '../../lib/format';
import type { ChatMessage } from '../../types/domain';

function RoleBadgeText(role: ChatMessage['senderRole']) {
  if (role === 'WEBMASTER') return 'Support LavoFlow';
  if (role === 'OWNER') return 'Propriétaire';
  return 'Gérant';
}

interface ChatMessageBubbleProps {
  msg: ChatMessage;
  isMine: boolean;
}

/** Bulle d'un message du fil actif (alignement et couleur selon l'auteur). */
export function ChatMessageBubble({ msg, isMine }: ChatMessageBubbleProps) {
  return (
    <div
      key={msg.id}
      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
    >
      <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        {msg.senderRole === 'WEBMASTER' && (
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        )}
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {msg.senderName}
        </span>
        <span>·</span>
        <span>{RoleBadgeText(msg.senderRole)}</span>
        <span>·</span>
        <span className="font-mono tabular-nums">
          {formatDateTime(msg.createdAtMs)}
        </span>
      </div>
      <div
        className={`max-w-[85%] sm:max-w-[70%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
          isMine
            ? 'bg-sky-600 text-white rounded-br-md'
            : msg.senderRole === 'WEBMASTER'
            ? 'bg-emerald-500/12 border border-emerald-500/30 text-slate-900 dark:text-slate-100 rounded-bl-md'
            : 'bg-slate-100 dark:bg-[#0B111D] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-md'
        }`}
      >
        {msg.text}
      </div>
    </div>
  );
}
