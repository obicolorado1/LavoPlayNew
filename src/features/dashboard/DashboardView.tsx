import { AlertTriangle, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { NavTabId } from '../../components/layout/NavConfig';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { formatElapsedSince, formatShortXof, formatXof, getDayKey, getEmployeeCompletedToday } from '../../lib/format';
import { slideUp, staggerContainer } from '../../lib/motion';
import { buildQueueViews } from '../../services/queueService';
import { BAY_STATUS_META, EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';

interface DashboardViewProps {
  onNavigate: (tab: NavTabId) => void;
  onOpenOrder: (orderId: string) => void;
  onNewWash: () => void;
}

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

      {/* KPI Grid (Single-level elevation, tabular numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {[
          { label: 'Recettes du jour', value: formatShortXof(stats.todayRevenue), full: formatXof(stats.todayRevenue), tab: 'cash' as NavTabId },
          { label: 'En attente', value: String(stats.waitingCount), full: `${stats.todayCount} véhicule(s) aujourd’hui`, tab: 'queue' as NavTabId },
          { label: 'En cours', value: String(stats.activeCount), full: `${stats.freeBays} baie(s) libre(s)`, tab: 'bays' as NavTabId },
          { label: 'Prêts à livrer', value: String(stats.readyCount), full: 'En attente de retrait', tab: 'queue' as NavTabId },
        ].map((kpi) => (
          <motion.button
            key={kpi.label}
            variants={slideUp}
            type="button"
            onClick={() => onNavigate(kpi.tab)}
            className="text-left p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-500/40 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl lg:text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.full}</p>
          </motion.button>
        ))}
      </div>

      {/* Late Queue Alert Banner (only shown when real late orders exist) */}
      {lateQueue.length > 0 && (
        <motion.div
          variants={slideUp}
          className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                {lateQueue.length} véhicule(s) en attente prolongée (&ge; {station?.queueAlertMinutes ?? 20} min)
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
      )}

      {/* Split Main Section: Bays Overview + Chart */}
      <div className="grid lg:grid-cols-12 gap-4 lg:gap-6">
        <motion.section
          variants={slideUp}
          className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              État des baies
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('bays')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Voir le plan
            </button>
          </div>
          {bays.length === 0 ? (
            <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
              Aucune baie configurée. Ajoutez vos baies dans les paramètres.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {bays.slice(0, 6).map((bay) => {
                const meta = BAY_STATUS_META[bay.status];
                return (
                  <button
                    key={bay.id}
                    type="button"
                    onClick={() =>
                      bay.currentWashOrderId ? onOpenOrder(bay.currentWashOrderId) : onNavigate('bays')
                    }
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {bay.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {bay.currentVehicleLabel
                          ? `${bay.currentTicketNumber} · ${bay.currentVehicleLabel}`
                          : `Gabarit max ${bay.vehicleSizeLimit} · ${bay.equipmentLabel || 'Standard'}`}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-xs font-semibold ${meta.textClass}`}>{meta.label}</p>
                      {bay.startedAtMs ? (
                        <p className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatElapsedSince(bay.startedAtMs, nowMs)}
                        </p>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </motion.section>

        <motion.section
          variants={slideUp}
          className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Prestations demandées
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Volumes</span>
          </div>
          {stats.topServices.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-500 dark:text-slate-400 text-center">
              Les statistiques apparaîtront dès le premier lavage enregistré.
            </div>
          ) : (
            <div className="flex-1 min-h-[220px] pt-4">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stats.topServices} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <XAxis type="number" allowDecimals={false} stroke="#64748B" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Commandes" fill="#0284C7" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </motion.section>
      </div>

      {/* Bottom Split: Team availability & Ready vehicles */}
      <div className="grid lg:grid-cols-12 gap-4 lg:gap-6">
        <motion.section
          variants={slideUp}
          className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Équipe active
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('team')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Gérer l’équipe
            </button>
          </div>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {employees.slice(0, 6).map((emp) => {
              const meta = EMPLOYEE_STATUS_META[emp.status];
              return (
                <div key={emp.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {emp.firstName} {emp.lastName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {emp.skillServiceIds.length} compétence(s) ·{' '}
                      {getEmployeeCompletedToday(emp, getDayKey(nowMs))} terminé(s)
                    </p>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${meta.textClass}`}>
                    {meta.label}
                  </span>
                </div>
              );
            })}
            {employees.length === 0 && (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                Aucun laveur enregistré.
              </p>
            )}
          </div>
        </motion.section>

        <motion.section
          variants={slideUp}
          className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Véhicules prêts
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {stats.readyCount}
            </span>
          </div>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {stats.readyOrders.map((ord) => (
              <button
                key={ord.id}
                type="button"
                onClick={() => onOpenOrder(ord.id)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {ord.vehicleLabel}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {ord.ticketNumber} · {ord.registrationNumber || 'Sans plaque'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatXof(ord.totalXof)}
                  </p>
                  <p
                    className={`text-xs ${
                      ord.paymentStatus === 'PAID'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {ord.paymentStatus === 'PAID' ? 'Payé' : 'À encaisser'}
                  </p>
                </div>
              </button>
            ))}
            {stats.readyOrders.length === 0 && (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                Aucun véhicule en attente de restitution.
              </p>
            )}
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
