import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { saveServicePackage } from '../../services/catalogRepository';
import type { ServicePackage } from '../../types/domain';

interface PackageEditorModalProps {
  open: boolean;
  editing: ServicePackage | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

/** Éditeur de forfait : champs, prestations incluses, activation. */
export function PackageEditorModal({ open, editing, onClose, onToast }: PackageEditorModalProps) {
  const { activeStationId } = useAuth();
  const { services } = useStationData();
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgPrice, setPkgPrice] = useState(7000);
  const [pkgServiceIds, setPkgServiceIds] = useState<string[]>([]);
  const [pkgActive, setPkgActive] = useState(true);

  // Amorçage du formulaire à chaque ouverture (création ou édition).
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setPkgName(editing.name);
      setPkgDesc(editing.description || '');
      setPkgPrice(editing.priceXof);
      setPkgServiceIds(editing.serviceIds);
      setPkgActive(editing.isActive);
    } else {
      setPkgName('');
      setPkgDesc('');
      setPkgPrice(7000);
      setPkgServiceIds([]);
      setPkgActive(true);
    }
  }, [open, editing]);

  const handleSavePkg = async () => {
    if (!activeStationId || !pkgName.trim() || pkgServiceIds.length === 0) return;
    await saveServicePackage(activeStationId, {
      id: editing?.id,
      name: pkgName,
      description: pkgDesc,
      priceXof: pkgPrice,
      serviceIds: pkgServiceIds,
      isActive: pkgActive,
    });
    onToast(editing ? 'Forfait mis à jour.' : 'Forfait créé.');
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? `Modifier ${editing.name}` : 'Nouveau forfait'}
    >
      <div className="space-y-4">
        <input
          type="text"
          value={pkgName}
          onChange={(e) => setPkgName(e.target.value)}
          placeholder="Nom du forfait (ex: Pack Premium)"
          className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        />
        <input
          type="text"
          value={pkgDesc}
          onChange={(e) => setPkgDesc(e.target.value)}
          placeholder="Description courte"
          className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        />
        <label className="block">
          <span className="text-xs text-slate-500">Prix forfaitaire (FCFA)</span>
          <input
            type="number"
            min={0}
            step={500}
            value={pkgPrice}
            onChange={(e) => setPkgPrice(Number(e.target.value) || 0)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
          />
        </label>
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Prestations incluses</p>
          {services.map((s) => {
            const checked = pkgServiceIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  setPkgServiceIds((prev) =>
                    prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id],
                  )
                }
                className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-xs cursor-pointer ${
                  checked ? 'border-sky-500 bg-sky-500/10' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <span>{s.name}</span>
                {checked && <Check className="w-4 h-4 text-sky-500" />}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={pkgActive}
            onChange={(e) => setPkgActive(e.target.checked)}
            className="h-4 w-4 accent-sky-600"
          />
          <span>Forfait actif</span>
        </label>
        <button
          type="button"
          onClick={() => void handleSavePkg()}
          className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          Enregistrer le forfait
        </button>
      </div>
    </ModalSheet>
  );
}
