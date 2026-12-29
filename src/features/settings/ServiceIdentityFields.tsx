import type { ServiceCategory } from '../../types/domain';

interface ServiceIdentityFieldsProps {
  serviceCategories: ServiceCategory[];
  name: string;
  onNameChange: (value: string) => void;
  categoryId: string;
  onCategoryIdChange: (value: string) => void;
  basePriceXof: number;
  onBasePriceXofChange: (value: number) => void;
  duration: number;
  onDurationChange: (value: number) => void;
  minTeam: number;
  onMinTeamChange: (value: number) => void;
  maxTeam: number;
  onMaxTeamChange: (value: number) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
}

/** Identité de la prestation : nom, catégorie, tarif de base, durée, équipe, description. */
export function ServiceIdentityFields({
  serviceCategories,
  name,
  onNameChange,
  categoryId,
  onCategoryIdChange,
  basePriceXof,
  onBasePriceXofChange,
  duration,
  onDurationChange,
  minTeam,
  onMinTeamChange,
  maxTeam,
  onMaxTeamChange,
  description,
  onDescriptionChange,
}: ServiceIdentityFieldsProps) {
  return (
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-500">Nom</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Catégorie</span>
          <select
            value={categoryId}
            onChange={(e) => onCategoryIdChange(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          >
            {serviceCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Tarif de base (FCFA)</span>
          <input
            type="number"
            min={0}
            step={500}
            value={basePriceXof}
            onChange={(e) => onBasePriceXofChange(Number(e.target.value) || 0)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Durée estimée (min)</span>
          <input
            type="number"
            min={5}
            max={480}
            value={duration}
            onChange={(e) => onDurationChange(Number(e.target.value) || 20)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Laveurs min</span>
            <input
              type="number"
              min={1}
              max={5}
              value={minTeam}
              onChange={(e) => onMinTeamChange(Number(e.target.value) || 1)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Laveurs max</span>
            <input
              type="number"
              min={minTeam}
              max={5}
              value={maxTeam}
              onChange={(e) => onMaxTeamChange(Number(e.target.value) || minTeam)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </label>
        </div>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-500">Description</span>
          <input
            type="text"
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
      </div>
  );
}
