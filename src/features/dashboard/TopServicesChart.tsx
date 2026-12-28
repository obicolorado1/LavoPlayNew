import { motion } from 'motion/react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { slideUp } from '../../lib/motion';

export interface TopServiceEntry {
  name: string;
  count: number;
}

/** Volumes des prestations les plus demandées (graphique en barres horizontal). */
export function TopServicesChart({ topServices }: { topServices: TopServiceEntry[] }) {
  return (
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
        {topServices.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-500 dark:text-slate-400 text-center">
            Les statistiques apparaîtront dès le premier lavage enregistré.
          </div>
        ) : (
          <div className="flex-1 min-h-[220px] pt-4">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topServices} layout="vertical" margin={{ left: 0, right: 12 }}>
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
  );
}
