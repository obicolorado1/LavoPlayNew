import { AlertTriangle, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { NavTabId } from '../../components/layout/NavConfig';
import { slideUp } from '../../lib/motion';
import type { QueueEntryView } from '../../services/queueService';

interface LateQueueBannerProps {
  lateQueue: QueueEntryView[];
  alertMinutes: number;
  onNavigate: (tab: NavTabId) => void;
}

/** Bandeau d'alerte des véhicules en attente prolongée (rien si aucun). */
export function LateQueueBanner({ lateQueue, alertMinutes, onNavigate }: LateQueueBannerProps) {
  if (lateQueue.length === 0) return null;

  return (
    <motion.div
      variants={slideUp}
      className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            {lateQueue.length} véhicule(s) en attente prolongée (&ge; {alertMinutes} min)
          </p>
          <p className="mt-0.5 text-xs text-amber-700/90 dark:text-amber-300/80">
            {lateQueue
              .slice(0, 2)
              .map((q) => `${q.order.ticketNumber} (${q.waitMinutes} min)`)
              .join(' · ')}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onNavigate('dispatch')}
        className="min-h-[40px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
      >
        <span>Ouvrir le Dispatch</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}
