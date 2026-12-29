import type { Bay, Employee, WashOrder } from '../types/domain';
import { PRIORITY_META } from './washWorkflowService';

export interface QueueEntryView {
  order: WashOrder;
  position: number;
  waitMinutes: number;
  isLate: boolean;
  estimatedStartMinutes: number;
}

export function sortQueuedOrders(orders: WashOrder[]): WashOrder[] {
  return [...orders]
    .filter((o) => o.status === 'QUEUED')
    .sort((a, b) => {
      const pa = PRIORITY_META[a.priority]?.weight ?? 1;
      const pb = PRIORITY_META[b.priority]?.weight ?? 1;
      if (pb !== pa) return pb - pa;
      if (a.queueSequence !== b.queueSequence) return a.queueSequence - b.queueSequence;
      return a.arrivalAtMs - b.arrivalAtMs;
    });
}

export function buildQueueViews(
  allOrders: WashOrder[],
  bays: Bay[],
  employees: Employee[],
  alertMinutes: number,
  nowMs: number,
): QueueEntryView[] {
  const sorted = sortQueuedOrders(allOrders);
  const activeBays = Math.max(
    1,
    bays.filter((b) => b.isActive && b.status !== 'MAINTENANCE' && b.status !== 'OUT_OF_SERVICE').length,
  );
  const freeBaysCount = bays.filter((b) => b.isActive && b.status === 'AVAILABLE').length;
  const activeWorkersCount = employees.filter(
    (e) => e.isActive && (e.status === 'AVAILABLE' || e.status === 'BUSY'),
  ).length;
  const effectiveParallelism = Math.max(
    1,
    Math.min(activeBays, activeWorkersCount > 0 ? activeWorkersCount : activeBays),
  );

  // Remaining work of currently running bays
  const bayRemaining: number[] = [];
  for (const b of bays) {
    if (!b.isActive || b.status === 'MAINTENANCE' || b.status === 'OUT_OF_SERVICE') continue;
    if (b.status === 'AVAILABLE') {
      bayRemaining.push(0);
    } else if (b.status === 'OCCUPIED' || b.status === 'RESERVED') {
      const elapsed = b.startedAtMs ? Math.max(0, Math.floor((nowMs - b.startedAtMs) / 60000)) : 0;
      const est = b.estimatedDurationMinutes ?? 30;
      bayRemaining.push(Math.max(5, est - elapsed));
    } else {
      bayRemaining.push(10);
    }
  }
  while (bayRemaining.length < effectiveParallelism) {
    bayRemaining.push(freeBaysCount > 0 ? 0 : 20);
  }
  bayRemaining.sort((a, b) => a - b);

  return sorted.map((order, idx) => {
    const waitMinutes = Math.max(0, Math.floor((nowMs - order.arrivalAtMs) / 60000));
    const slotEta = bayRemaining[0] ?? 0;
    bayRemaining[0] = slotEta + Math.max(10, order.estimatedDurationMinutes);
    bayRemaining.sort((a, b) => a - b);

    return {
      order,
      position: idx + 1,
      waitMinutes,
      isLate: waitMinutes >= alertMinutes,
      estimatedStartMinutes: slotEta,
    };
  });
}

/**
 * Descriptions d'événement pour un échange de séquences dans la file
 * (réordonnancement manuel §7.6) : une entrée par commande concernée.
 */
export interface QueueDragSwap {
  fromId: string;
  toId: string;
}

/**
 * Glisser-déposer desktop (§7.6) : un dépôt n'est valable que sur une
 * autre commande de même priorité — même garde que les boutons ↑↓
 * (`handleReorder`). L'échange de séquences est ensuite exécuté par la
 * transaction historisée existante (`swapQueueOrder`).
 */
export function resolveQueueDragSwap(
  orders: WashOrder[],
  draggedId: string,
  targetId: string,
): QueueDragSwap | null {
  if (draggedId === targetId) return null;
  const from = orders.find((o) => o.id === draggedId);
  const to = orders.find((o) => o.id === targetId);
  if (!from || !to || from.priority !== to.priority) return null;
  return { fromId: draggedId, toId: targetId };
}

export function describeQueueSwap(
  a: { ticketNumber: string; queueSequence: number },
  b: { ticketNumber: string; queueSequence: number },
): [string, string] {
  return [
    `Réordonnancé dans la file : séquence ${a.queueSequence} → ${b.queueSequence} (échange avec ${b.ticketNumber})`,
    `Réordonnancé dans la file : séquence ${b.queueSequence} → ${a.queueSequence} (échange avec ${a.ticketNumber})`,
  ];
}
