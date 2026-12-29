import { describe, expect, it } from 'vitest';
import { buildQueueViews, describeQueueSwap, resolveQueueDragSwap, sortQueuedOrders } from '../queueService';
import { makeBay, makeEmployee, makeOrder, NOW } from './fixtures';

describe('file d’attente (§7)', () => {
  it('trie en FIFO à priorité égale (séquence puis arrivée)', () => {
    const orders = [
      makeOrder({ id: 'c', queueSequence: 3 }),
      makeOrder({ id: 'a', queueSequence: 1 }),
      makeOrder({ id: 'b', queueSequence: 2 }),
    ];
    expect(sortQueuedOrders(orders).map((o) => o.id)).toEqual(['a', 'b', 'c']);
  });

  it('place les priorités autorisées avant l’ordre FIFO', () => {
    const orders = [
      makeOrder({ id: 'normal-ancien', queueSequence: 1, priority: 'NORMAL' }),
      makeOrder({ id: 'urgent-recent', queueSequence: 9, priority: 'URGENT' }),
      makeOrder({ id: 'prio-milieu', queueSequence: 5, priority: 'PRIORITY' }),
    ];
    expect(sortQueuedOrders(orders).map((o) => o.id)).toEqual([
      'urgent-recent',
      'prio-milieu',
      'normal-ancien',
    ]);
  });

  it('ne retient que les commandes en file (statut QUEUED)', () => {
    const orders = [
      makeOrder({ id: 'attente', queueSequence: 2 }),
      makeOrder({ id: 'affectee', queueSequence: 1, status: 'ASSIGNED' }),
      makeOrder({ id: 'annulee', queueSequence: 3, status: 'CANCELLED' }),
    ];
    expect(sortQueuedOrders(orders).map((o) => o.id)).toEqual(['attente']);
  });

  it('recalcule des positions contiguës à partir des entrées actives', () => {
    const orders = [
      makeOrder({ id: 'a', queueSequence: 10 }),
      makeOrder({ id: 'b', queueSequence: 20 }),
      makeOrder({ id: 'c', queueSequence: 30 }),
    ];
    const views = buildQueueViews(orders, [makeBay()], [makeEmployee()], 20, NOW);
    expect(views.map((v) => [v.order.id, v.position])).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]);

    // Après affectation du premier, les positions se resserrent (pas de trou).
    const after = buildQueueViews(
      orders.map((o) => (o.id === 'a' ? { ...o, status: 'ASSIGNED' as const } : o)),
      [makeBay()],
      [makeEmployee()],
      20,
      NOW,
    );
    expect(after.map((v) => [v.order.id, v.position])).toEqual([
      ['b', 1],
      ['c', 2],
    ]);
  });

  it('signale le retard selon le seuil configurable et estime un démarrage (>= 0)', () => {
    const late = makeOrder({ arrivalAtMs: NOW - 30 * 60_000 });
    const views = buildQueueViews([late], [makeBay()], [makeEmployee()], 20, NOW);
    expect(views[0]!.waitMinutes).toBe(30);
    expect(views[0]!.isLate).toBe(true);
    expect(views[0]!.estimatedStartMinutes).toBeGreaterThanOrEqual(0);
  });
});

describe('historisation du réordonnancement (§7.6)', () => {
  it('produit une description par commande, avec tickets et séquences échangées', () => {
    const [descA, descB] = describeQueueSwap(
      { ticketNumber: 'LAV-2026-0001', queueSequence: 1 },
      { ticketNumber: 'LAV-2026-0002', queueSequence: 2 },
    );
    expect(descA).toContain('LAV-2026-0002');
    expect(descA).toContain('1 → 2');
    expect(descB).toContain('LAV-2026-0001');
    expect(descB).toContain('2 → 1');
  });
});

describe('glisser-déposer desktop de la file (§7.6)', () => {
  const orders = [
    makeOrder({ id: 'a', queueSequence: 1 }),
    makeOrder({ id: 'b', queueSequence: 2 }),
    makeOrder({ id: 'c', queueSequence: 3 }),
    makeOrder({ id: 'urgent', queueSequence: 9, priority: 'URGENT' }),
  ];

  it('autorise l’échange entre commandes de même priorité, même non adjacentes', () => {
    expect(resolveQueueDragSwap(orders, 'a', 'c')).toEqual({ fromId: 'a', toId: 'c' });
    expect(resolveQueueDragSwap(orders, 'c', 'b')).toEqual({ fromId: 'c', toId: 'b' });
  });

  it('refuse le dépôt sur soi-même ou sur une commande inconnue', () => {
    expect(resolveQueueDragSwap(orders, 'a', 'a')).toBeNull();
    expect(resolveQueueDragSwap(orders, 'a', 'inconnue')).toBeNull();
    expect(resolveQueueDragSwap(orders, 'inconnue', 'b')).toBeNull();
  });

  it('refuse le dépôt entre priorités différentes (même garde que les boutons ↑↓)', () => {
    expect(resolveQueueDragSwap(orders, 'urgent', 'a')).toBeNull();
    expect(resolveQueueDragSwap(orders, 'a', 'urgent')).toBeNull();
  });
});
