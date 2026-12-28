import { Send } from 'lucide-react';
import type { FormEvent } from 'react';

interface ChatComposerProps {
  draft: string;
  onDraftChange: (value: string) => void;
  sending: boolean;
  placeholder: string;
  onSubmit: (e: FormEvent) => void;
}

/** Zone de saisie et d'envoi du message (Entrée pour envoyer). */
export function ChatComposer({ draft, onDraftChange, sending, placeholder, onSubmit }: ChatComposerProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="p-3 lg:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D131F] flex items-end gap-2 shrink-0"
    >
      <textarea
        rows={1}
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void onSubmit(e);
          }
        }}
        placeholder={placeholder}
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
  );
}
