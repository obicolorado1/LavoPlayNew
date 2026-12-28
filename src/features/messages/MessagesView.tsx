import { Headset, MessageSquare, Send, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime } from '../../lib/format';
import {
  markSupportRead,
  sendInternalMessage,
  sendSupportMessage,
} from '../../services/chatRepository';
import type { ChatMessage } from '../../types/domain';

function RoleBadgeText(role: ChatMessage['senderRole']) {
  if (role === 'WEBMASTER') return 'Support LavoFlow';
  if (role === 'OWNER') return 'Propriétaire';
  return 'Gérant';
}

export function MessagesView({ onToast }: { onToast: (msg: string) => void }) {
  const { user, activeStationId, isManagerMode, actorDisplayName, can } = useAuth();
  const { station, internalMessages, supportThread, supportMessages } = useStationData();

  const canSupport = can('canContactSupport');
  const [channel, setChannel] = useState<'internal' | 'support'>('internal');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeMessages = channel === 'internal' ? internalMessages : supportMessages;
  const supportUnread = supportThread?.unreadForStation ?? 0;

  useEffect(() => {
    if (channel === 'support' && !canSupport) {
      setChannel('internal');
    }
  }, [channel, canSupport]);

  useEffect(() => {
    if (channel === 'support' && activeStationId && canSupport && supportUnread > 0) {
      void markSupportRead(activeStationId, 'station');
    }
  }, [channel, activeStationId, canSupport, supportUnread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages.length, channel]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeStationId || !user || sending) return;
    setSending(true);
    try {
      if (channel === 'internal') {
        await sendInternalMessage({
          stationId: activeStationId,
          text,
          senderId: user.uid,
          senderName: actorDisplayName,
          senderRole: isManagerMode ? 'MANAGER' : 'OWNER',
        });
      } else {
        await sendSupportMessage({
          stationId: activeStationId,
          stationName: station?.name || 'Station client',
          ownerId: station?.ownerId || user.uid,
          ownerName: actorDisplayName,
          text,
          senderId: user.uid,
          senderName: actorDisplayName,
          senderRole: isManagerMode ? 'MANAGER' : 'OWNER',
        });
      }
      setDraft('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Envoi impossible.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Messagerie &amp; Support
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Communication temps réel entre la direction et l’équipe, et assistance LavoFlow.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setChannel('internal')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              channel === 'internal'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Équipe interne</span>
          </button>

          {canSupport && (
            <button
              type="button"
              onClick={() => setChannel('support')}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                channel === 'support'
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Headset className="w-3.5 h-3.5" />
              <span>Support LavoFlow</span>
              {supportUnread > 0 && (
                <span className="font-mono text-[11px] font-bold text-amber-400">
                  ({supportUnread})
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Chat container */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col h-[calc(100vh-16rem)] min-h-[420px] max-h-[680px] overflow-hidden">
        {/* Channel header */}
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

        {/* Messages stream */}
        <div className="flex-1 overflow-y-auto px-4 lg:px-5 py-4 space-y-3">
          {activeMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-slate-400 py-10">
              <MessageSquare className="w-9 h-9 opacity-60" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {channel === 'internal'
                  ? 'Aucun message interne pour le moment'
                  : 'Démarrez une conversation avec le support'}
              </p>
              <p className="text-xs max-w-xs">
                {channel === 'internal'
                  ? 'Transmettez ici les consignes de quart, remarques caisse ou incidents baies entre le propriétaire et les gérants.'
                  : 'Notre équipe support reçoit vos messages en temps réel et répond directement dans ce fil.'}
              </p>
            </div>
          ) : (
            activeMessages.map((msg) => {
              const isMine =
                channel === 'internal'
                  ? (isManagerMode ? 'MANAGER' : 'OWNER') === msg.senderRole &&
                    msg.senderName === actorDisplayName
                  : msg.senderRole !== 'WEBMASTER';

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
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => void handleSend(e)}
          className="p-3 lg:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D131F] flex items-end gap-2 shrink-0"
        >
          <textarea
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend(e);
              }
            }}
            placeholder={
              channel === 'internal'
                ? 'Écrire une consigne interne…'
                : 'Décrire votre question pour le support LavoFlow…'
            }
            className="flex-1 min-h-[44px] max-h-28 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Envoyer"
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Envoyer</span>
          </button>
        </form>
      </div>
    </div>
  );
}
