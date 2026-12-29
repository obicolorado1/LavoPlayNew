import { Copy, Trash2 } from 'lucide-react';
import { formatDateTime } from '../../lib/format';
import { ROLE_LABEL } from '../../services/washWorkflowService';
import type { StationInvitation } from '../../types/domain';

interface PendingInvitationsListProps {
  invitations: StationInvitation[];
  onCopyLink: (code: string) => void;
  onRevoke: (invitation: StationInvitation) => void;
}

/** Invitations en attente : copie du lien ou révocation. */
export function PendingInvitationsList({ invitations, onCopyLink, onRevoke }: PendingInvitationsListProps) {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <h3 className="font-display text-base font-semibold">
        Invitations en attente ({invitations.length})
      </h3>
      {invitations.length === 0 ? (
        <p className="text-xs text-slate-500">Aucune invitation en cours.</p>
      ) : (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
          {invitations.map((inv) => (
            <div key={inv.code} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono font-semibold text-slate-900 dark:text-white">
                  {inv.code} · <span className="font-sans text-sky-500">{ROLE_LABEL[inv.role]}</span>
                </p>
                <p className="text-slate-500">
                  {inv.email ? inv.email : 'Lien ouvert à tout compte Google'} · expire le{' '}
                  {formatDateTime(inv.expiresAtMs)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void onCopyLink(inv.code)}
                  className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1.5 font-medium cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copier lien</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onRevoke(inv)}
                  aria-label="Révoquer"
                  className="min-h-[34px] min-w-[34px] rounded-lg border border-rose-500/30 text-rose-500 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
