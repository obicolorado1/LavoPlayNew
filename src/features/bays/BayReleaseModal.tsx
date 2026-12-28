import { ModalSheet } from '../../components/ui/ModalSheet';
import type { Bay } from '../../types/domain';

type ReleaseTarget = 'AVAILABLE' | 'CLEANING' | 'MAINTENANCE';

interface BayReleaseModalProps {
  bay: Bay | null;
  target: ReleaseTarget;
  onTargetChange: (target: ReleaseTarget) => void;
  reason: string;
  onReasonChange: (value: string) => void;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirmation de libération synchronisée d'une baie occupée (dossier remis en file). */
export function BayReleaseModal({
  bay,
  target,
  onTargetChange,
  reason,
  onReasonChange,
  busy,
  onClose,
  onConfirm,
}: BayReleaseModalProps) {
  return (
    <ModalSheet
      open={!!bay}
      onClose={onClose}
      title={bay ? `Libérer ${bay.name}` : ''}
      subtitle={
        bay?.currentTicketNumber
          ? `Dossier ${bay.currentTicketNumber} · ${bay.currentVehicleLabel}`
          : undefined
      }
    >
      {bay && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            Le dossier <strong>{bay.currentTicketNumber}</strong> sera remis en file
            d’attente et l’équipe (
            {(bay.currentWorkerNames ?? []).join(', ') || 'laveurs affectés'}) sera
            automatiquement libérée en une seule transaction.
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Nouveau statut de la baie</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { status: 'MAINTENANCE', label: 'Maintenance' },
                  { status: 'CLEANING', label: 'Nettoyage' },
                  { status: 'AVAILABLE', label: 'Disponible' },
                ] as { status: 'AVAILABLE' | 'CLEANING' | 'MAINTENANCE'; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.status}
                  type="button"
                  onClick={() => onTargetChange(opt.status)}
                  className={`min-h-[40px] rounded-xl border text-xs font-medium cursor-pointer ${
                    target === opt.status
                      ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Motif (optionnel)</span>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              placeholder="Ex. Panne Kärcher, coupure d’eau, transfert urgent…"
              className="mt-1 w-full p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm resize-none"
            />
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
          >
            {busy
              ? 'Libération en cours…'
              : 'Confirmer la libération synchronisée'}
          </button>
        </div>
      )}
    </ModalSheet>
  );
}
