import { equipmentLabel } from '../../lib/equipments';
import { formatClockTime, formatDuration, formatElapsedSince } from '../../lib/format';
import { BAY_STATUS_META } from '../../services/washWorkflowService';
import type { Bay, BayStatus, ServiceCategory, WashOrder } from '../../types/domain';

const BAY_IMAGES = [
  '/src/assets/images/bay_exterior_foam_1798472740503.jpg',
  '/src/assets/images/bay_detailing_suv_1798472740618.jpg',
];

interface BayCardProps {
  bay: Bay;
  index: number;
  serviceCategories: ServiceCategory[];
  washOrders: WashOrder[];
  nowMs: number;
  busy: boolean;
  onOpenOrder: (orderId: string) => void;
  onStatusChange: (bayId: string, status: BayStatus) => void;
  onRequestRelease: (bay: Bay) => void;
}

/**
 * Carte d'une baie : photo, véhicule/équipe/prestations liés si occupée,
 * sinon équipement et catégories compatibles ; actions dossier/libération
 * ou changement rapide de statut.
 */
export function BayCard({
  bay,
  index,
  serviceCategories,
  washOrders,
  nowMs,
  busy,
  onOpenOrder,
  onStatusChange,
  onRequestRelease,
}: BayCardProps) {
  const meta = BAY_STATUS_META[bay.status];
  const isOccupied = bay.status === 'OCCUPIED' || bay.status === 'RESERVED';
  const elapsedMin = bay.startedAtMs
    ? Math.max(0, Math.floor((nowMs - bay.startedAtMs) / 60000))
    : 0;
  const remainingMin =
    bay.estimatedDurationMinutes && bay.startedAtMs
      ? Math.max(0, bay.estimatedDurationMinutes - elapsedMin)
      : 0;
  const catNames = bay.compatibleServiceCategoryIds
    .map((cid) => serviceCategories.find((c) => c.id === cid)?.name)
    .filter(Boolean);
  const linkedOrder = bay.currentWashOrderId
    ? washOrders.find((o) => o.id === bay.currentWashOrderId)
    : undefined;
  const linkedServices = linkedOrder?.servicesSnapshot
    .map((s) => s.serviceName)
    .join(' · ');


  return (
    <div
      key={bay.id}
      className="rounded-2xl overflow-hidden bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col"
    >
      <div className="relative h-36 bg-slate-900 overflow-hidden">
        <img
          src={BAY_IMAGES[index % BAY_IMAGES.length]}
          alt={bay.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-opacity ${
            isOccupied ? 'opacity-90' : 'opacity-45'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090D14]/90 via-[#090D14]/35 to-transparent" />
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-xs text-slate-300">
              {bay.code} · Max {bay.vehicleSizeLimit}
            </p>
            <h3 className="font-display text-lg font-semibold text-white truncate">
              {bay.name}
            </h3>
          </div>
          <span className={`text-xs font-semibold shrink-0 ${meta.textClass}`}>
            {meta.label}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2 text-xs">
          {isOccupied && bay.currentWashOrderId ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {bay.currentVehicleLabel}
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
                  {bay.currentTicketNumber}
                </span>
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                Équipe : {(bay.currentWorkerNames ?? []).join(', ') || '—'}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Prestations : {linkedServices || '—'}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Immatriculation :{' '}
                {bay.currentRegistration || linkedOrder?.registrationNumber || '—'}
                {bay.assignedAtMs ? ` · Affectée ${formatClockTime(bay.assignedAtMs)}` : ''}
              </p>
              <p className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {bay.startedAtMs
                  ? `Écoulé ${formatElapsedSince(bay.startedAtMs, nowMs)} · Restant ~${formatDuration(remainingMin)}`
                  : 'Réservée — en attente de démarrage'}
              </p>
            </>
          ) : (
            <>
              <p className="text-slate-600 dark:text-slate-300">
                {bay.equipmentLabel || (bay.equipmentIds?.length ? bay.equipmentIds.map(equipmentLabel).join(' · ') : 'Équipement standard')}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {catNames.length > 0 ? catNames.join(' · ') : 'Toutes catégories de services'}
              </p>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          {isOccupied && bay.currentWashOrderId ? (
            <div className="flex items-center gap-2 w-full">
              <button
                type="button"
                onClick={() => onOpenOrder(bay.currentWashOrderId!)}
                className="flex-1 min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
              >
                Ouvrir le dossier
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRequestRelease(bay)}
                className="min-h-[40px] px-3 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Libérer
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 w-full">
              {(
                [
                  { status: 'AVAILABLE', label: 'Libre' },
                  { status: 'CLEANING', label: 'Nettoyage' },
                  { status: 'MAINTENANCE', label: 'Maint.' },
                ] as { status: BayStatus; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.status}
                  type="button"
                  disabled={busy || bay.status === opt.status}
                  onClick={() => void onStatusChange(bay.id, opt.status)}
                  className={`min-h-[38px] rounded-lg text-xs font-medium border cursor-pointer transition-colors disabled:cursor-default ${
                    bay.status === opt.status
                      ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
