import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { saveServiceCategory } from '../../services/catalogRepository';

/** Catégories de prestations : ajout et activation. */
export function ServiceCategoriesSection({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId } = useAuth();
  const { serviceCategories } = useStationData();
  const [newScName, setNewScName] = useState('');

  return (
    <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <h3 className="font-display text-base font-semibold">Catégories de prestations</h3>
      <div className="flex gap-2">
        <input
          type="text"
          value={newScName}
          onChange={(e) => setNewScName(e.target.value)}
          placeholder="Ex : Traitement céramique"
          className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        />
        <button
          type="button"
          onClick={async () => {
            if (!activeStationId || !newScName.trim()) return;
            await saveServiceCategory(activeStationId, {
              name: newScName,
              color: '#38BDF8',
              sortOrder: serviceCategories.length + 1,
              isActive: true,
            });
            setNewScName('');
            onToast('Catégorie ajoutée.');
          }}
          className="min-h-[40px] px-3 rounded-xl bg-sky-600 text-white cursor-pointer"
          aria-label="Ajouter catégorie prestation"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
        {serviceCategories.map((c) => (
          <div key={c.id} className="py-2 flex items-center justify-between gap-2">
            <span className={c.isActive ? '' : 'line-through opacity-50'}>{c.name}</span>
            <button
              type="button"
              onClick={async () => {
                if (!activeStationId) return;
                await saveServiceCategory(activeStationId, {
                  id: c.id,
                  name: c.name,
                  color: c.color,
                  sortOrder: c.sortOrder,
                  isActive: !c.isActive,
                });
              }}
              className="text-xs text-sky-600 dark:text-sky-400 cursor-pointer"
            >
              {c.isActive ? 'Désactiver' : 'Activer'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
