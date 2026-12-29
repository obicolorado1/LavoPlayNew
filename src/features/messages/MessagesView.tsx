import { Headset, MessageSquare, Users } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import {
  markSupportRead,
  sendInternalMessage,
  sendSupportMessage,
} from '../../services/chatRepository';
import { ChatChannelHeader, type ChatChannel } from './ChatChannelHeader';
import { ChatComposer } from './ChatComposer';
import { ChatMessageBubble } from './ChatMessageBubble';

/**
 * Messagerie &amp; Support : canal interne propriétaire ↔ gérants et
 * fil de support direct avec le webmaster LavoFlow. Présentation
 * déléguée à ChatChannelHeader, ChatMessageBubble et ChatComposer
 * (Phase 8).
 */
export function MessagesView({ onToast }: { onToast: (msg: string) => void }) {
  const { user, activeStationId, isManagerMode, actorDisplayName, can } = useAuth();
  const { station, internalMessages, supportThread, supportMessages } = useStationData();

  const canSupport = can('canContactSupport');
  const [channel, setChannel] = useState<ChatChannel>('internal');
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
        <ChatChannelHeader
          channel={channel}
          actorDisplayName={actorDisplayName}
          supportThread={supportThread}
        />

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

              return <ChatMessageBubble key={msg.id} msg={msg} isMine={isMine} />;
            })
          )}
          <div ref={bottomRef} />
        </div>

        <ChatComposer
          draft={draft}
          onDraftChange={setDraft}
          sending={sending}
          placeholder={
            channel === 'internal'
              ? 'Écrire une consigne interne…'
              : 'Décrire votre question pour le support LavoFlow…'
          }
          onSubmit={(e) => void handleSend(e)}
        />
      </div>
    </div>
  );
}
