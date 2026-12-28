import { motion } from 'motion/react';
import { useMemo } from 'react';
import type { NavTabId } from '../../components/layout/NavConfig';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { staggerContainer } from '../../lib/motion';
import { buildQueueViews } from '../../services/queueService';
import { BaysOverviewCard } from './BaysOverviewCard';
import { DashboardKpiGrid } from './DashboardKpiGrid';
import { LateQueueBanner } from './LateQueueBanner';
import { ReadyVehiclesCard } from './ReadyVehiclesCard';
import { TeamActivityCard } from './TeamActivityCard';
import { TopServicesChart } from './TopServicesChart';

interface DashboardViewProps {
  onNavigate: (tab: NavTabId) => void;
  onOpenOrder: (orderId: string) => void;
  onNewWash: () => void;
}

/**
 * Tableau de bord d'exploitation : indicateurs du jour, alertes de retard,
 * état des baies, volumes de prestations, équipe et véhicules prêts.
 * Les statistiques sont calculées ici ; chaque carte est un composant
 * dédié du même dossier (Phase 8).
 */
export function DashboardView({ onNavigate, onOpenOrder, onNewWash }: DashboardViewProps) {
  const { station, washOrders, bays, employees, payments } = useStationData();
  const nowMs = useNowTick();

  const stats = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const dayMs = startOfDay.getTime();

    const todayOrders = washOrders.filter((o) => o.arrivalAtMs >= dayMs && o.status !== 'CANCELLED');
    const waiting = washOrders.filter((o) => o.status === 'QUEUED');
    const active = washOrders.filter((o) =>
      ['ASSIGNED', 'IN_PROGRESS', 'QUALITY_CHECK'].includes(o.status),
    );
    const ready = washOrders.filter((o) => o.status === 'READY_FOR_PICKUP');
    const todayRevenue = payments
      .filter((p) => p.paidAtMs >= dayMs)
      .reduce((sum, p) => sum + p.amountXof, 0);

    const srvCounts = new Map<string, number>();
    for (const ord of washOrders) {
      if (ord.status === 'CANCELLED') continue;
      for (const s of ord.servicesSnapshot) {
        srvCounts.set(s.serviceName, (srvCounts.get(s.serviceName) ?? 0) + 1);
      }
    }
    const topServices = [...srvCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name: name.length > 16 ? `${name.slice(0, 16)}…` : name,
        count,
      }));

    const freeBays = bays.filter((b) => b.isActive && b.status === 'AVAILABLE').length;
    const freeWorkers = employees.filter(
      (e) => e.isActive && e.status === 'AVAILABLE' && e.currentAssignmentCount < e.maxConcurrentAssignments,
    ).length;

    return {
      todayCount: todayOrders.length,
      waitingCount: waiting.length,
      activeCount: active.length,
      readyCount: ready.length,
      todayRevenue,
      topServices,
      freeBays,
      totalBays: bays.filter((b) => b.isActive).length,
      freeWorkers,
      totalWorkers: employees.filter((e) => e.isActive).length,
      readyOrders: ready.slice(0, 4),
    };
  }, [washOrders, bays, employees, payments]);

  const queueViews = useMemo(
    () => buildQueueViews(washOrders, bays, employees, station?.queueAlertMinutes ?? 20, nowMs),
    [washOrders, bays, employees, station?.queueAlertMinutes, nowMs],
  );
  const lateQueue = queueViews.filter((q) => q.isLate);

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* Greeting / Mobile title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {station?.name}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {stats.freeBays}/{stats.totalBays} baies libres · {stats.freeWorkers}/{stats.totalWorkers} laveurs disponibles
          </p>
        </div>
        {washOrders.length === 0 && (
          <button
            type="button"
            onClick={onNewWash}
            className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enregistrer un premier véhicule
          </button>
        )}
      </div>

      <DashboardKpiGrid
        todayRevenue={stats.todayRevenue}
        todayCount={stats.todayCount}
        waitingCount={stats.waitingCount}
        activeCount={stats.activeCount}
        readyCount={stats.readyCount}
        freeBays={stats.freeBays}
        onNavigate={onNavigate}
      />

      <LateQueueBanner
        lateQueue={lateQueue}
        alertMinutes={station?.queueAlertMinutes ?? 20}
        onNavigate={onNavigate}
      />

      {/* Split Main Section: Bays Overview + Chart */}
      <div className="grid lg:grid-cols-12 gap-4 lg:gap-6">
        <BaysOverviewCard
          bays={bays}
          nowMs={nowMs}
          onNavigate={onNavigate}
          onOpenOrder={onOpenOrder}
        />
        <TopServicesChart topServices={stats.topServices} />
      </div>

      {/* Bottom Split: Team availability & Ready vehicles */}
      <div className="grid lg:grid-cols-12 gap-4 lg:gap-6">
        <TeamActivityCard employees={employees} nowMs={nowMs} onNavigate={onNavigate} />
        <ReadyVehiclesCard
          readyOrders={stats.readyOrders}
          readyCount={stats.readyCount}
          onOpenOrder={onOpenOrder}
        />
      </div>
    </motion.div>
  );
}
