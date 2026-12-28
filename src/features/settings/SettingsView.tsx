import { useState } from 'react';
import { AppSettingsTab } from './AppSettingsTab';
import { AuditLogsTab } from './AuditLogsTab';
import { BaysSettingsTab } from './BaysSettingsTab';
import { CatalogSettingsTab } from './CatalogSettingsTab';
import { StationSettingsTab } from './StationSettingsTab';

type SettingsSection = 'station' | 'catalog' | 'bays' | 'audit' | 'app';

export function SettingsView({ onToast }: { onToast: (msg: string) => void }) {
  const [section, setSection] = useState<SettingsSection>('station');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Paramètres &amp; personnalisation
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Configurez votre catalogue, vos tarifs FCFA, vos baies, l’audit, les exports CSV et la PWA.
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'station', label: 'Station' },
            { id: 'catalog', label: 'Catalogue & Tarifs' },
            { id: 'bays', label: 'Baies' },
            { id: 'audit', label: 'Audit & Exports' },
            { id: 'app', label: 'Apparence & PWA' },
          ] as { id: SettingsSection; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              section === tab.id
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {section === 'station' && <StationSettingsTab onToast={onToast} />}
      {section === 'catalog' && <CatalogSettingsTab onToast={onToast} />}
      {section === 'bays' && <BaysSettingsTab onToast={onToast} />}
      {section === 'audit' && <AuditLogsTab onToast={onToast} />}
      {section === 'app' && <AppSettingsTab onToast={onToast} />}
    </div>
  );
}
