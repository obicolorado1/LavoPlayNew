import { Building2, Check, ChevronDown, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { ROLE_LABEL } from '../../services/washWorkflowService';

/**
 * Sélecteur de station (multi-tenant) de la barre latérale bureau.
 * État d'ouverture et fermeture au clic extérieur encapsulés ici.
 */
export function StationSwitcher({ onOpenNewStation }: { onOpenNewStation: () => void }) {
  const { userStations, activeStationId, role, activeManager, isManagerMode, selectStation } =
    useAuth();
  const { station } = useStationData();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <>
  <div className="px-3 py-3 border-b border-slate-200/80 dark:border-slate-800/70" ref={switcherRef}>
    <div className="relative">
      <button
        type="button"
        onClick={() => setSwitcherOpen((v) => !v)}
        className="w-full p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {station?.logoUrl ? (
            <img
              src={station.logoUrl}
              alt=""
              className="h-8 w-8 rounded-lg object-contain shrink-0 bg-white p-0.5"
            />
          ) : (
            <Building2 className="w-4 h-4 text-sky-500 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {station?.name || 'Ma station'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {isManagerMode
                ? `${activeManager?.jobTitle || 'Gérant'} (PIN)`
                : `${station?.commune || station?.city || 'Côte d’Ivoire'} · ${ROLE_LABEL[role]}`}
            </p>
          </div>
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {switcherOpen && (
        <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-50">
          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {userStations.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  selectStation(st.id);
                  setSwitcherOpen(false);
                }}
                className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                <span className="truncate font-medium">{st.name}</span>
                {st.id === activeStationId && (
                  <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setSwitcherOpen(false);
              onOpenNewStation();
            }}
            className="w-full px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Créer ou rejoindre</span>
          </button>
        </div>
      )}
    </div>
  </div>
    </>
  );
}
