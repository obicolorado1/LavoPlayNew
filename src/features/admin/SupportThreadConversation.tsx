import { CheckCircle2, MessageSquare, RotateCcw, Send } from 'lucide-react';
import type { FormEvent, RefObject } from 'react';
import { formatDateTime } from '../../lib/format';
import type { ChatMessage, SupportThread } from '../../types/domain';

interface SupportThreadConversationProps {
  thread: SupportThread | null;
  messages: ChatMessage[];
  reply: string;
  onReplyChange: (value: string) => void;
  sending: boolean;
  onSubmit: (e: FormEvent) => void;
  onToggleStatus: () => void;
  bottomRef: RefObject<HTMLDivElement | null>;
}

/** Conversation active côté webmaster : fil, marquage résolu et réponse. */
export function SupportThreadConversation({
  thread,
  messages,
  reply,
  onReplyChange,
  sending,
  onSubmit,
  onToggleStatus,
  bottomRef,
}: SupportThreadConversationProps) {
  return (
    <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[680px]">
      {!thread ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-slate-400 text-center gap-2">
          <MessageSquare className="w-9 h-9 opacity-60" />
          <p className="text-sm">Sélectionnez une station pour lire et répondre.</p>
        </div>
      ) : (
        <>
          <div className="px-4 lg:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D131F]">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {thread.stationName}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                Contact : {thread.ownerName} · ID {thread.stationId}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleStatus}
              className="min-h-[36px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 hover:border-sky-500"
            >
              {thread.status === 'RESOLVED' ? (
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
            onSubmit={onSubmit}
            className="p-3 lg:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D131F] flex items-end gap-2"
          >
            <textarea
              rows={1}
              value={reply}
              onChange={(e) => onReplyChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void onSubmit(e);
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
  );
}
