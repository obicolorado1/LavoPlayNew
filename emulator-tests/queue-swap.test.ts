/**
 * Rejeu émulateur — réordonnancement transactionnel de la file (§7.6/A5).
 * Le glisser-déposer desktop et les boutons ↑↓ partagent cette transaction :
 * échange des séquences + un événement QUEUE_REORDERED par commande.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { swapQueueOrder } from '../src/services/operations/orderUpdates';
import type { WashOrder } from '../src/types/domain';
import {
  asFirestore,
  cleanupTestEnv,
  OWNER_NAME,
  OWNER_UID,
  resetAndActivate,
  seedBase,
  seedOrder,
  STATION_ID,
  type RulesTestEnvironment,
} from './setup';

let env: RulesTestEnvironment;

beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  env = await resetAndActivate();
});

afterAll(async () => {
  vi.restoreAllMocks();
  await cleanupTestEnv();
});

beforeEach(async () => {
  env = await resetAndActivate();
  await seedBase(env);
});

const db = () => asFirestore(env.authenticatedContext(OWNER_UID, { email_verified: true }));

async function readOrder(id: string): Promise<WashOrder> {
  const snap = await getDoc(doc(db(), 'stations', STATION_ID, 'washOrders', id));
  if (!snap.exists()) throw new Error(`Commande absente : ${id}`);
  return { id: snap.id, ...snap.data() } as WashOrder;
}

describe('swapQueueOrder (émulateur)', () => {
  it('échange les séquences et historise QUEUE_REORDERED sur les deux commandes', async () => {
    await seedOrder(env, 'ord-a', { ticketNumber: 'LAV-2026-0001', queueSequence: 1 });
    await seedOrder(env, 'ord-b', { ticketNumber: 'LAV-2026-0002', queueSequence: 2 });

    await swapQueueOrder(STATION_ID, await readOrder('ord-a'), await readOrder('ord-b'), {
      userId: OWNER_UID,
      userName: OWNER_NAME,
    });

    expect((await readOrder('ord-a')).queueSequence).toBe(2);
    expect((await readOrder('ord-b')).queueSequence).toBe(1);

    for (const [orderId, otherTicket] of [
      ['ord-a', 'LAV-2026-0002'],
      ['ord-b', 'LAV-2026-0001'],
    ] as const) {
      const events = await getDocs(
        collection(db(), 'stations', STATION_ID, 'washOrders', orderId, 'events'),
      );
      expect(events.docs).toHaveLength(1);
      const evt = events.docs[0]!;
      expect(evt.data().eventType).toBe('QUEUE_REORDERED');
      expect(String(evt.data().description)).toContain(otherTicket);
      expect(evt.data().performedBy).toBe(OWNER_UID);
    }
  });
});
