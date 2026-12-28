import { AlertTriangle, ArrowDown, ArrowUp, Plus, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { formatDuration, formatXof } from '../../lib/format';
import { swapQueueOrder, updateOrderPriority } from '../../services/operationsRepository';
import { buildQueueViews } from '../../services/queueService';
import { analyzeOrderAllocation } from '../../services/resourceAllocationService';
import { ORDER_STATUS_META, PRIORITY_META } from '../../services/washWorkflowService';
import type { PriorityLevel, WashOrder } from '../../types/domain';
import { AllocationModal } from './AllocationModal';

type QueueFilter = 'all' | 'assignable' | 'priority' | 'late' | 'active' | 'ready';

interface QueueViewProps {
  onOpenOrder: (orderId: string) => void;
  onNewWash: () => void;
  onToast: (msg: string) => void;
}

export function QueueView({ onOpenOrder, onNewWash, onToast }: QueueViewProps) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { station, washOrders, bays, employees, vehicleCategories } = useStationData();
  const nowMs = useNowTick();
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'fifo' | 'priority' | 'wait'>('priority');
  const [assigningOrder, setAssigningOrder] = useState<WashOrder | null>(null);
  const [busyId, setBusyId] = useState('');

  const alertMinutes = station?.queueAlertMinutes ?? 20;

  const queueViews = useMemo(
    () => buildQueueViews(washOrders, bays, employees, alertMinutes, nowMs),
    [washOrders, bays, employees, alertMinutes, nowMs],
  );

  const enrichedQueue = useMemo(
    () =>
      queueViews.map((qv) => ({
        ...qv,
        analysis: analyzeOrderAllocation(qv.order, bays, employees, vehicleCategories),
      })),
    [queueViews, bays, employees, vehicleCategories],
  );

  const inProgressOrders = useMemo(
    () =>
      washOrders.filter((o) =>
        ['ASSIGNED', 'IN_PROGRESS', 'QUALITY_CHECK'].includes(o.status),
      ),
    [washOrders],
  );

  const readyOrders = useMemo(
    () => washOrders.filter((o) => o.status === 'READY_FOR_PICKUP'),
    [washOrders],
  );

  const filteredQueue = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = enrichedQueue;
    if (filter === 'assignable') list = list.filter((i) => i.analysis.suggestions.length > 0);
    if (filter === 'priority') list = list.filter((i) => i.order.priority !== 'NORMAL');
    if (filter === 'late') list = list.filter((i) => i.isLate);
    if (q) {
      list = list.filter(
        (i) =>
          i.order.ticketNumber.toLowerCase().includes(q) ||
          i.order.vehicleLabel.toLowerCase().includes(q) ||
          (i.order.registrationNumber || '').toLowerCase().includes(q) ||
          (i.order.customerName || '').toLowerCase().includes(q),
      );
    }
    const sorted = [...list];
    if (sortBy === 'fifo') {
      sorted.sort((a, b) => a.order.queueSequence - b.order.queueSequence);
    } else if (sortBy === 'wait') {
      sorted.sort((a, b) => b.waitMinutes - a.waitMinutes);
    }
    return sorted;
  }, [enrichedQueue, filter, searchTerm, sortBy]);

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (!activeStationId || !user) return;
    const targetIdx = index + direction;
    const a = filteredQueue[index]?.order;
    const b = filteredQueue[targetIdx]?.order;
    if (!a || !b || a.priority !== b.priority) return;
    setBusyId(a.id);
    try {
      await swapQueueOrder(activeStationId, a, b, { userId: user.uid, userName: actorDisplayName });
    } finally {
      setBusyId('');
    }
  };

  const handleCyclePriority = async (order: WashOrder) => {
    if (!activeStationId || !user) return;
    const next: PriorityLevel =
      order.priority === 'NORMAL'
        ? 'PRIORITY'
        : order.priority === 'PRIORITY'
          ? 'URGENT'
          : 'NORMAL';
    setBusyId(order.id);
    try {
      await updateOrderPriority(
        activeStationId,
        order.id,
        next,
        `Changement manuel depuis la file`,
        user.uid,
        actorDisplayName,
      );
      onToast(`${order.ticketNumber} → Priorité ${PRIORITY_META[next].label}`);
    } finally {
      setBusyId('');
    }
  };

  const showOperationalList = filter === 'active' || filter === 'ready';
  const operationalList = filter === 'active' ? inProgressOrders : readyOrders;

  return (
    <div className="space-y-5">
      {/* Header summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            File d’attente
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {enrichedQueue.length} en attente · {inProgressOrders.length} en cours · {readyOrders.length} prêt(s)
          </p>
        </div>
        <button
          type="button"
          onClick={onNewWash}
          className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Entrée véhicule</span>
        </button>
      </div>

      {/* Search & Sort Toolbar */}
      {!showOperationalList && (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Ticket, plaque, véhicule ou client…"
              className="w-full min-h-[40px] pl-10 pr-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'fifo' | 'priority' | 'wait')}
            aria-label="Trier la file"
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs font-medium shrink-0"
          >
            <option value="priority">Tri : Priorité + FIFO</option>
            <option value="fifo">Tri : Ancienneté (FIFO)</option>
            <option value="wait">Tri : Temps d’attente</option>
          </select>
        </div>
      )}

      {/* Filter Segmented Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'all', label: `En attente (${enrichedQueue.length})` },
            { id: 'assignable', label: 'Affectables' },
            { id: 'priority', label: 'Prioritaires' },
            { id: 'late', label: 'En retard' },
            { id: 'active', label: `En cours (${inProgressOrders.length})` },
            { id: 'ready', label: `Prêts (${readyOrders.length})` },
          ] as { id: QueueFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Queue List */}
      {showOperationalList ? (
        <div className="space-y-3">
          {operationalList.map((ord) => {
            const meta = ORDER_STATUS_META[ord.status];
            return (
              <div
                key={ord.id}
                onClick={() => onOpenOrder(ord.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onOpenOrder(ord.id)}
                className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-500/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span>{ord.ticketNumber}</span>
                    <span>·</span>
                    <span className={`font-sans font-semibold ${meta.textClass}`}>{meta.label}</span>
                  </div>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white truncate">
                    {ord.vehicleLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                    {ord.activeBayName ? `${ord.activeBayName} · ` : ''}
                    {ord.activeWorkerNames?.join(', ') || 'Équipe non assignée'}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatXof(ord.totalXof)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ord.paymentStatus === 'PAID' ? 'Payé' : 'À encaisser'}
                  </p>
                </div>
              </div>
            );
          })}
          {operationalList.length === 0 && (
            <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
              Aucun véhicule dans cette catégorie actuellement.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredQueue.map((item, idx) => {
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
                  className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: Position + Ticket + Vehicle */}
                    <div className="flex items-start gap-3.5 min-w-0">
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
                            ? `Ressources prêtes : ${analysis.suggestions[0].bay.name} + ${analysis.suggestions[0].workers.map((w) => w.firstName).join(', ')}`
                            : analysis.blockingReason || 'En attente de ressources'}
                        </p>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || busyId === order.id}
                          onClick={() => void handleReorder(idx, -1)}
                          aria-label="Monter dans la file"
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filteredQueue.length - 1 || busyId === order.id}
                          onClick={() => void handleReorder(idx, 1)}
                          aria-label="Descendre dans la file"
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => void handleCyclePriority(order)}
                          className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                        >
                          Priorité
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setAssigningOrder(order)}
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
            })}
          </AnimatePresence>

          {filteredQueue.length === 0 && (
            <div className="py-12 px-6 text-center rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Aucun véhicule ne correspond à ce filtre.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Ajoutez un véhicule à la file pour démarrer le suivi en temps réel.
              </p>
            </div>
          )}
        </div>
      )}

      <AllocationModal
        order={assigningOrder}
        onClose={() => setAssigningOrder(null)}
        onAssigned={onToast}
      />
    </div>
  );
}
