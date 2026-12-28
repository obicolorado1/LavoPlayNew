import { AlertTriangle, Bell, Clock, CreditCard, WifiOff } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { elapsedMinutes } from '../../lib/format';
import {
  getEffectiveLimits,
  getMonthlyOrderCount,
  getStationLockMessage,
  getStationLockReason,
  getTrialDaysLeft,
  isStationSuspended,
} from '../../lib/saasPlans';
import type { NavTabId } from '../layout/NavConfig';

interface AlertItem {
  id: string;
  title: string;
  detail: string;
  severity: 'danger' | 'warn' | 'info';
  target: NavTabId;
}

export function NotificationCenter({ onNavigate }: { onNavigate: (tab: NavTabId) => void }) {
  const { station, washOrders, pendingDrafts } = useStationData();
  const nowMs = useNowTick();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const alerts = useMemo<AlertItem[]>(() => {
    const items: AlertItem[] = [];
    const lockReason = getStationLockReason(station, nowMs);
    if (isStationSuspended(station, nowMs)) {
      items.push({
        id: 'suspended',
        title:
          lockReason === 'TRIAL_EXPIRED'
            ? 'Essai gratuit expiré'
            : lockReason === 'SUBSCRIPTION_EXPIRED'
              ? 'Abonnement expiré'
              : 'Station suspendue',
        detail: getStationLockMessage(station, nowMs),
        severity: 'danger',
        target: 'billing',
      });
    } else if (station?.subscriptionStatus === 'TRIALING') {
      const days = getTrialDaysLeft(station, nowMs);
      if (days <= 5) {
        items.push({
          id: 'trial',
          title: `Essai gratuit : ${days} jour(s) restant(s)`,
          detail: 'Choisissez un forfait FCFA pour éviter toute interruption.',
          severity: days <= 2 ? 'danger' : 'warn',
          target: 'billing',
        });
      }
    }

    const limits = getEffectiveLimits(station);
    const usedOrders = getMonthlyOrderCount(station, nowMs);
    if (limits.maxOrdersPerMonth > 0 && usedOrders / limits.maxOrdersPerMonth >= 0.85) {
      items.push({
        id: 'quota-orders',
        title: 'Quota mensuel bientôt atteint',
        detail: `${usedOrders} / ${limits.maxOrdersPerMonth} tickets utilisés ce mois-ci.`,
        severity: usedOrders >= limits.maxOrdersPerMonth ? 'danger' : 'warn',
        target: 'billing',
      });
    }

    const alertMin = station?.queueAlertMinutes ?? 20;
    const lateCount = washOrders.filter(
      (o) => o.status === 'QUEUED' && elapsedMinutes(o.arrivalAtMs, nowMs) >= alertMin,
    ).length;
    if (lateCount > 0) {
      items.push({
        id: 'late-queue',
        title: `${lateCount} véhicule(s) en attente prolongée`,
        detail: `Dépassement du seuil de ${alertMin} min.`,
        severity: 'warn',
        target: 'queue',
      });
    }

    const readyUnpaid = washOrders.filter(
      (o) => o.status === 'READY_FOR_PICKUP' && o.paymentStatus !== 'PAID',
    ).length;
    if (readyUnpaid > 0) {
      items.push({
        id: 'ready-unpaid',
        title: `${readyUnpaid} lavage(s) prêt(s) non encaissé(s)`,
        detail: 'Pensez à encaisser avant la remise des clés.',
        severity: 'info',
        target: 'cash',
      });
    }

    if (pendingDrafts.length > 0) {
      items.push({
        id: 'drafts',
        title: `${pendingDrafts.length} brouillon(s) hors ligne`,
        detail: 'En attente de synchronisation vers la base.',
        severity: 'info',
        target: 'settings',
      });
    }

    return items;
  }, [station, washOrders, pendingDrafts, nowMs]);

  const iconFor = (id: string) => {
    if (id === 'suspended' || id === 'trial' || id === 'quota-orders') return CreditCard;
    if (id === 'late-queue') return Clock;
    if (id === 'drafts') return WifiOff;
    return AlertTriangle;
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Alertes et notifications"
        className="relative min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px]" />
        {alerts.length > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold leading-4 text-center tabular-nums">
            {alerts.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Alertes station ({alerts.length})
            </span>
          </div>
          {alerts.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 text-center">
              Tout est calme : aucune alerte active.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-80 overflow-y-auto">
              {alerts.map((a) => {
                const Icon = iconFor(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      onNavigate(a.target);
                      setOpen(false);
                    }}
                    className="w-full p-3.5 text-left flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        a.severity === 'danger'
                          ? 'text-rose-500'
                          : a.severity === 'warn'
                            ? 'text-amber-500'
                            : 'text-sky-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {a.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {a.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
