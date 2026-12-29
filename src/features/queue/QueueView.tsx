import { AnimatePresence } from 'motion/react';
import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { swapQueueOrder, updateOrderPriority } from '../../services/operationsRepository';
import { buildQueueViews, resolveQueueDragSwap } from '../../services/queueService';
import { analyzeOrderAllocation } from '../../services/resourceAllocationService';
import { PRIORITY_META } from '../../services/washWorkflowService';
import type { PriorityLevel, WashOrder } from '../../types/domain';
import { AllocationModal } from './AllocationModal';
import { OperationalOrdersList } from './OperationalOrdersList';
import { QueueOrderCard } from './QueueOrderCard';
import { QueueToolbar, type QueueFilter, type QueueSort } from './QueueToolbar';

/**
 * File d'attente : dérivations (vues enrichies, filtres, tris), actions
 * de réordonnancement/priorité historisées, et présentation déléguée à
 * QueueToolbar / QueueOrderCard / OperationalOrdersList (Phase 8).
 */
export function QueueView({
  onOpenOrder,
  onNewWash,
  onToast,
}: {
  onOpenOrder: (orderId: string) => void;
  onNewWash: () => void;
  onToast: (msg: string) => void;
}) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { station, washOrders, bays, employees, vehicleCategories } = useStationData();
  const nowMs = useNowTick();
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<QueueSort>('priority');
  const [assigningOrder, setAssigningOrder] = useState<WashOrder | null>(null);
  const [busyId, setBusyId] = useState('');
  const [draggedId, setDraggedId] = useState('');
  const [dragOverId, setDragOverId] = useState('');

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

  // Glisser-déposer desktop (§7.6) : le dépôt échange les séquences via la
  // même transaction historisée que les boutons ↑↓ (mobile inchangé).
  const handleDragDrop = async (targetId: string) => {
    const swap = resolveQueueDragSwap(
      filteredQueue.map((i) => i.order),
      draggedId,
      targetId,
    );
    setDraggedId('');
    setDragOverId('');
    if (!swap || !activeStationId || !user) return;
    const a = filteredQueue.find((i) => i.order.id === swap.fromId)?.order;
    const b = filteredQueue.find((i) => i.order.id === swap.toId)?.order;
    if (!a || !b) return;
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
      <QueueToolbar
        pendingCount={enrichedQueue.length}
        inProgressCount={inProgressOrders.length}
        readyCount={readyOrders.length}
        onNewWash={onNewWash}
        showSearch={!showOperationalList}
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        filter={filter}
        onFilterChange={setFilter}
      />

      {showOperationalList ? (
        <OperationalOrdersList orders={operationalList} onOpenOrder={onOpenOrder} />
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredQueue.map((item, idx) => (
              <QueueOrderCard
                key={item.order.id}
                item={item}
                index={idx}
                queueLength={filteredQueue.length}
                busy={busyId === item.order.id}
                onOpenOrder={onOpenOrder}
                onReorder={handleReorder}
                onCyclePriority={handleCyclePriority}
                onAssign={setAssigningOrder}
                isDragging={draggedId === item.order.id}
                isDragOver={dragOverId === item.order.id && draggedId !== item.order.id && draggedId !== ''}
                onDragStart={setDraggedId}
                onDragOver={setDragOverId}
                onDrop={(id) => void handleDragDrop(id)}
                onDragEnd={() => {
                  setDraggedId('');
                  setDragOverId('');
                }}
              />
            ))}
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
