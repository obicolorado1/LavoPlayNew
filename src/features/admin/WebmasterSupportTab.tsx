import { useEffect, useRef, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/firebase';
import {
  markSupportRead,
  sendSupportMessage,
  setSupportThreadStatus,
} from '../../services/chatRepository';
import type { ChatMessage, SupportThread } from '../../types/domain';
import { SupportThreadConversation } from './SupportThreadConversation';
import { SupportThreadsList } from './SupportThreadsList';

interface WebmasterSupportTabProps {
  onToast: (msg: string) => void;
  onUnreadTotalChange?: (count: number) => void;
}

/**
 * Support webmaster : abonnements temps réel aux fils clients, lecture
 * marquée côté admin et réponses. Présentation déléguée à
 * SupportThreadsList et SupportThreadConversation (Phase 8).
 */
export function WebmasterSupportTab({ onToast, onUnreadTotalChange }: WebmasterSupportTabProps) {
  const { user } = useAuth();
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'supportThreads'),
      orderBy('lastMessageAtMs', 'desc'),
      limit(60),
    );
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SupportThread, 'id'>),
      }));
      setThreads(rows);
      const total = rows.reduce((sum, t) => sum + (t.unreadForAdmin || 0), 0);
      onUnreadTotalChange?.(total);
      setSelectedId((prev) => (prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id || ''));
    });
    return unsub;
  }, [onUnreadTotalChange]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'supportThreads', selectedId, 'messages'),
      orderBy('createdAtMs', 'asc'),
      limit(120),
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        })),
      );
    });
    return unsub;
  }, [selectedId]);

  const activeThread = threads.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    if (activeThread && activeThread.unreadForAdmin > 0) {
      void markSupportRead(activeThread.id, 'admin');
    }
  }, [activeThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, selectedId]);

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !activeThread || !user || sending) return;
    setSending(true);
    try {
      await sendSupportMessage({
        stationId: activeThread.stationId,
        stationName: activeThread.stationName,
        ownerId: activeThread.ownerId,
        ownerName: activeThread.ownerName,
        text,
        senderId: user.uid,
        senderName: 'Support LavoFlow',
        senderRole: 'WEBMASTER',
      });
      setReply('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erreur d’envoi.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!activeThread) return;
    const next = activeThread.status === 'RESOLVED' ? 'OPEN' : 'RESOLVED';
    await setSupportThreadStatus(activeThread.id, next);
    onToast(next === 'RESOLVED' ? 'Ticket marqué résolu.' : 'Ticket rouvert.');
  };

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-4 min-h-[540px]">
      <SupportThreadsList threads={threads} selectedId={selectedId} onSelect={setSelectedId} />

      <SupportThreadConversation
        thread={activeThread}
        messages={messages}
        reply={reply}
        onReplyChange={setReply}
        sending={sending}
        onSubmit={(e) => void handleReply(e)}
        onToggleStatus={() => void handleToggleStatus()}
        bottomRef={bottomRef}
      />
    </div>
  );
}
