import { CheckCircle2, Headset, MessageSquare, RotateCcw, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/firebase';
import { formatDateTime } from '../../lib/format';
import {
  markSupportRead,
  sendSupportMessage,
  setSupportThreadStatus,
} from '../../services/chatRepository';
import type { ChatMessage, SupportThread } from '../../types/domain';

interface WebmasterSupportTabProps {
  onToast: (msg: string) => void;
  onUnreadTotalChange?: (count: number) => void;
}

export function WebmasterSupportTab({ onToast, onUnreadTotalChange }: WebmasterSupportTabProps) {
  const { user } = useAuth();
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'supportThreads'),
      orderBy('lastMessageAtMs', 'desc'),
      limit(60),
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SupportThread, 'id'>),
      }));
      setThreads(rows);
      const total = rows.reduce((sum, t) => sum + (t.unreadForAdmin || 0), 0);
      onUnreadTotalChange?.(total);
      setSelectedId((prev) => (prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id || ''));
    });
    return unsub;
  }, [onUnreadTotalChange]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'supportThreads', selectedId, 'messages'),
      orderBy('createdAtMs', 'asc'),
      limit(120),
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        })),
      );
    });
    return unsub;
  }, [selectedId]);

  const activeThread = threads.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    if (activeThread && activeThread.unreadForAdmin > 0) {
      void markSupportRead(activeThread.id, 'admin');
    }
  }, [activeThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, selectedId]);

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !activeThread || !user || sending) return;
    setSending(true);
    try {
      await sendSupportMessage({
        stationId: activeThread.stationId,
        stationName: activeThread.stationName,
        ownerId: activeThread.ownerId,
        ownerName: activeThread.ownerName,
        text,
        senderId: user.uid,
        senderName: 'Support LavoFlow',
        senderRole: 'WEBMASTER',
      });
      setReply('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur d’envoi.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!activeThread) return;
    const next = activeThread.status === 'RESOLVED' ? 'OPEN' : 'RESOLVED';
    await setSupportThreadStatus(activeThread.id, next);
    onToast(next === 'RESOLVED' ? 'Ticket marqué résolu.' : 'Ticket rouvert.');
  };

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-4 min-h-[540px]">
      {/* Threads list */}
      <aside className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[680px]">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Headset className="w-4 h-4 text-sky-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Fils clients ({threads.length})
            </h3>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {threads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Aucune demande de support pour le moment.
            </div>
          ) : (
            threads.map((t) => {
              const selected = t.id === selectedId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full p-3.5 text-left transition-colors cursor-pointer space-y-1 ${
                    selected
                      ? 'bg-sky-500/12 border-l-2 border-l-sky-500'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {t.stationName}
                    </span>
                    {t.unreadForAdmin > 0 ? (
                      <span className="text-xs font-mono font-bold text-amber-500 shrink-0">
                        {t.unreadForAdmin}
                      </span>
                    ) : (
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          t.status === 'RESOLVED' ? 'text-emerald-500' : 'text-slate-400'
                        }`}
                      >
                        {t.status === 'RESOLVED' ? 'Résolu' : 'Ouvert'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {t.lastMessage}
                  </p>
                  <p className="text-[10px] font-mono tabular-nums text-slate-400">
                    {t.ownerName} · {formatDateTime(t.lastMessageAtMs)}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Active thread */}
      <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[680px]">
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-slate-400 text-center gap-2">
            <MessageSquare className="w-9 h-9 opacity-60" />
            <p className="text-sm">Sélectionnez une station pour lire et répondre.</p>
          </div>
        ) : (
          <>
            <div className="px-4 lg:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D131F]">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {activeThread.stationName}
                </h3>
                <p className="text-[11px] text-slate-500 truncate">
                  Contact : {activeThread.ownerName} · ID {activeThread.stationId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleStatus()}
                className="min-h-[36px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 hover:border-sky-500"
              >
                {activeThread.status === 'RESOLVED' ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rouvrir</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Marquer résolu</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 lg:px-5 py-4 space-y-3">
              {messages.map((msg) => {
                const isAdmin = msg.senderRole === 'WEBMASTER';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                  >
                    <p className="text-[11px] text-slate-500 mb-1 px-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {msg.senderName}
                      </span>{' '}
                      · {msg.senderRole === 'MANAGER' ? 'Gérant' : msg.senderRole === 'OWNER' ? 'Propriétaire' : 'Webmaster'}{' '}
                      · <span className="font-mono tabular-nums">{formatDateTime(msg.createdAtMs)}</span>
                    </p>
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                        isAdmin
                          ? 'bg-sky-600 text-white rounded-br-md'
                          : 'bg-slate-100 dark:bg-[#0B111D] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-md'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => void handleReply(e)}
              className="p-3 lg:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D131F] flex items-end gap-2"
            >
              <textarea
                rows={1}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleReply(e);
                  }
                }}
                placeholder="Répondre à la station cliente…"
                className="flex-1 min-h-[44px] max-h-28 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-sm resize-none"
              />
              <button
                type="submit"
                disabled={sending || !reply.trim()}
                className="min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
                <span>Répondre</span>
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
