import { AlertTriangle, ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDuration, formatXof } from '../../lib/format';
import type { QueueEntryView } from '../../services/queueService';
import type { OrderAllocationAnalysis } from '../../services/resourceAllocationService';
import { PRIORITY_META } from '../../services/washWorkflowService';
import type { WashOrder } from '../../types/domain';

export type EnrichedQueueEntry = QueueEntryView & { analysis: OrderAllocationAnalysis };

interface QueueOrderCardProps {
  item: EnrichedQueueEntry;
  index: number;
  queueLength: number;
  busy: boolean;
  onOpenOrder: (orderId: string) => void;
  onReorder: (index: number, direction: -1 | 1) => Promise<void>;
  onCyclePriority: (order: WashOrder) => Promise<void>;
  onAssign: (order: WashOrder) => void;
  isDragging: boolean;
  isDragOver: boolean;
  onDragStart: (orderId: string) => void;
  onDragOver: (orderId: string) => void;
  onDrop: (orderId: string) => void;
  onDragEnd: () => void;
}

/** Carte d'un véhicule en attente : position, attente, ressources prêtes et actions file. */
export function QueueOrderCard({
  item,
  index,
  queueLength,
  busy,
  onOpenOrder,
  onReorder,
  onCyclePriority,
  onAssign,
  isDragging,
  isDragOver,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: QueueOrderCardProps) {
  const { order, position, waitMinutes, isLate, estimatedStartMinutes, analysis } = item;
  const prioMeta = PRIORITY_META[order.priority];
  const canAssign = analysis.suggestions.length > 0;

  return (
    <motion.div
      layout
      key={order.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className={`p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border transition-colors ${
        isDragOver
          ? 'border-sky-500 ring-2 ring-sky-500/60'
          : 'border-slate-200 dark:border-slate-800'
      } ${isDragging ? 'opacity-50' : ''}`}
    >
      <div
        draggable={!busy}
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', order.id);
          onDragStart(order.id);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          onDragOver(order.id);
        }}
        onDragEnd={() => onDragEnd()}
        onDrop={(e) => {
          e.preventDefault();
          onDrop(order.id);
        }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-grab active:cursor-grabbing"
      >
        {/* Left: Position + Ticket + Vehicle */}
        <div className="flex items-start gap-3.5 min-w-0">
          <span className="hidden lg:inline-flex pt-3 text-slate-400 dark:text-slate-600" aria-hidden="true">
            <GripVertical className="w-4 h-4" />
          </span>
          <button
            type="button"
            onClick={() => onOpenOrder(order.id)}
            className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center shrink-0 cursor-pointer"
          >
            <span className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white leading-none">
              #{position}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-medium">{order.ticketNumber}</span>
              <span>·</span>
              <span>{order.vehicleCategoryName}</span>
              <span>·</span>
              <span className={`font-semibold ${prioMeta.textClass}`}>
                {prioMeta.label}
              </span>
              {isLate && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Retard ({waitMinutes} min)
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenOrder(order.id)}
              className="mt-1 text-left font-display text-base font-semibold text-slate-900 dark:text-white hover:text-sky-500 transition-colors truncate block max-w-full cursor-pointer"
            >
              {order.vehicleLabel}
              {order.registrationNumber ? ` — ${order.registrationNumber}` : ''}
            </button>

            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 truncate">
              {order.servicesSnapshot.map((s) => s.serviceName).join(' · ')}
            </p>

            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Attente <span className="font-mono tabular-nums">{waitMinutes} min</span> ·
              Début estimé ~<span className="font-mono tabular-nums">{estimatedStartMinutes} min</span> ·
              Durée <span className="font-mono tabular-nums">{formatDuration(order.estimatedDurationMinutes)}</span> ·{' '}
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200 font-medium">
                {formatXof(order.totalXof)}
              </span>
            </p>

            <p
              className={`mt-1 text-xs font-medium ${
                canAssign
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {canAssign
                ? `Ressources prêtes : ${analysis.suggestions[0]!.bay.name} + ${analysis.suggestions[0]!.workers.map((w) => w.firstName).join(', ')}`
                : analysis.blockingReason || 'En attente de ressources'}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={index === 0 || busy}
              onClick={() => void onReorder(index, -1)}
              aria-label="Monter dans la file"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={index === queueLength - 1 || busy}
              onClick={() => void onReorder(index, 1)}
              aria-label="Descendre dans la file"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onCyclePriority(order)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              Priorité
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAssign(order)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              canAssign
                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Affecter
          </button>
        </div>
      </div>
    </motion.div>
  );
}
