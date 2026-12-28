import { Headset, Users } from 'lucide-react';
import type { SupportThread } from '../../types/domain';

export type ChatChannel = 'internal' | 'support';

interface ChatChannelHeaderProps {
  channel: ChatChannel;
  actorDisplayName: string;
  supportThread: SupportThread | null;
}

/** En-tête du canal actif (interne ou support) avec statut du ticket. */
export function ChatChannelHeader({ channel, actorDisplayName, supportThread }: ChatChannelHeaderProps) {
  return (
    <div className="px-4 lg:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70 dark:bg-[#0D131F]">
      <div className="flex items-center gap-2.5 min-w-0">
        {channel === 'internal' ? (
          <Users className="w-4 h-4 text-sky-500 shrink-0" />
        ) : (
          <Headset className="w-4 h-4 text-emerald-500 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            {channel === 'internal'
              ? 'Canal interne · Propriétaire ↔ Gérants'
              : 'Support direct LavoFlow · Station ↔ Webmaster'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {channel === 'internal'
              ? `Vous écrivez en tant que : ${actorDisplayName}`
              : supportThread?.status === 'RESOLVED'
              ? 'Ticket marqué résolu · écrivez pour rouvrir'
              : 'Assistance technique, facturation et abonnements'}
          </p>
        </div>
      </div>
      {channel === 'support' && supportThread && (
        <span
          className={`text-[11px] font-semibold shrink-0 ${
            supportThread.status === 'RESOLVED'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-sky-600 dark:text-sky-400'
          }`}
        >
          {supportThread.status === 'RESOLVED' ? 'Résolu' : 'Ouvert'}
        </span>
      )}
    </div>
  );
}
