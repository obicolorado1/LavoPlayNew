import { Check, ChevronDown, ChevronUp, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatXof } from '../../lib/format';
import {
  saveServiceCategory,
  saveServicePackage,
  saveVehicleCategory,
} from '../../services/catalogRepository';
import type { ServiceItem, ServicePackage, VehicleSizeClass } from '../../types/domain';
import { ServiceEditorModal } from './ServiceEditorModal';

export function CatalogSettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId } = useAuth();
  const { vehicleCategories, serviceCategories, services, packages } = useStationData();

  const [newVcName, setNewVcName] = useState('');
  const [newVcSize, setNewVcSize] = useState<VehicleSizeClass>('M');
  const [newScName, setNewScName] = useState('');

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<ServicePackage | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgPrice, setPkgPrice] = useState(7000);
  const [pkgServiceIds, setPkgServiceIds] = useState<string[]>([]);
  const [pkgActive, setPkgActive] = useState(true);

  const openPkgModal = (pkg?: ServicePackage) => {
    if (pkg) {
      setEditingPkg(pkg);
      setPkgName(pkg.name);
      setPkgDesc(pkg.description || '');
      setPkgPrice(pkg.priceXof);
      setPkgServiceIds(pkg.serviceIds);
      setPkgActive(pkg.isActive);
    } else {
      setEditingPkg(null);
      setPkgName('');
      setPkgDesc('');
      setPkgPrice(7000);
      setPkgServiceIds([]);
      setPkgActive(true);
    }
    setPkgModalOpen(true);
  };

  const handleSavePkg = async () => {
    if (!activeStationId || !pkgName.trim() || pkgServiceIds.length === 0) return;
    await saveServicePackage(activeStationId, {
      id: editingPkg?.id,
      name: pkgName,
      description: pkgDesc,
      priceXof: pkgPrice,
      serviceIds: pkgServiceIds,
      isActive: pkgActive,
    });
    onToast(editingPkg ? 'Forfait mis à jour.' : 'Forfait créé.');
    setPkgModalOpen(false);
  };

  // Réorganisation (§4.2/§4.3) : après déplacement, on renumérote toute la
  // liste (1..n) pour absorber d'éventuels sortOrder en double.
  const moveVehicleCategory = async (id: string, dir: -1 | 1) => {
    if (!activeStationId) return;
    const sorted = [...vehicleCategories].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((c) => c.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      if (c.sortOrder !== i + 1) {
        await saveVehicleCategory(activeStationId, {
          id: c.id,
          name: c.name,
          description: c.description,
          sizeClass: c.sizeClass,
          sortOrder: i + 1,
          isActive: c.isActive,
        });
      }
    }
    onToast('Ordre des catégories mis à jour.');
  };

  const moveServiceCategory = async (id: string, dir: -1 | 1) => {
    if (!activeStationId) return;
    const sorted = [...serviceCategories].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((c) => c.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= sorted.length) return;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      if (c.sortOrder !== i + 1) {
        await saveServiceCategory(activeStationId, {
          id: c.id,
          name: c.name,
          description: c.description,
          color: c.color,
          sortOrder: i + 1,
          isActive: c.isActive,
        });
      }
    }
    onToast('Ordre des catégories mis à jour.');
  };

  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Vehicle Categories */}
        <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-display text-base font-semibold">Catégories de véhicules</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newVcName}
              onChange={(e) => setNewVcName(e.target.value)}
              placeholder="Ex : Coupé, Utilitaire"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <select
              value={newVcSize}
              onChange={(e) => setNewVcSize(e.target.value as VehicleSizeClass)}
              className="w-20 min-h-[40px] px-2 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            >
              {(['XS', 'S', 'M', 'L', 'XL'] as VehicleSizeClass[]).map((sz) => (
                <option key={sz} value={sz}>{sz}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={async () => {
                if (!activeStationId || !newVcName.trim()) return;
                await saveVehicleCategory(activeStationId, {
                  name: newVcName,
                  sizeClass: newVcSize,
                  sortOrder: vehicleCategories.length + 1,
                  isActive: true,
                });
                setNewVcName('');
                onToast('Catégorie ajoutée.');
              }}
              className="min-h-[40px] px-3 rounded-xl bg-sky-600 text-white cursor-pointer"
              aria-label="Ajouter catégorie véhicule"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
            {vehicleCategories.map((c, idx) => (
              <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                <span className={c.isActive ? '' : 'line-through opacity-50'}>
                  {c.name} · <span className="text-xs text-slate-500 font-mono">{c.sizeClass}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className="flex flex-col">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void moveVehicleCategory(c.id, -1)}
                      aria-label={`Monter ${c.name}`}
                      className="h-6 w-7 inline-flex items-center justify-center text-slate-500 hover:text-sky-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === vehicleCategories.length - 1}
                      onClick={() => void moveVehicleCategory(c.id, 1)}
                      aria-label={`Descendre ${c.name}`}
                      className="h-6 w-7 inline-flex items-center justify-center text-slate-500 hover:text-sky-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!activeStationId) return;
                      await saveVehicleCategory(activeStationId, {
                        id: c.id,
                        name: c.name,
                        description: c.description,
                        sizeClass: c.sizeClass,
                        sortOrder: c.sortOrder,
                        isActive: !c.isActive,
                      });
                    }}
                    className="text-xs text-sky-600 dark:text-sky-400 cursor-pointer"
                  >
                    {c.isActive ? 'Désactiver' : 'Activer'}
                  </button>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Service Categories */}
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
      </div>

      {/* Services with per-category FCFA pricing */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold">
            Prestations &amp; grilles tarifaires FCFA
          </h3>
          <button
            type="button"
            onClick={() => {
              setEditingService(null);
              setServiceModalOpen(true);
            }}
            className="min-h-[38px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Prestation</span>
          </button>
        </div>
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
          {services.map((s) => (
            <div key={s.id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className={`font-medium truncate ${s.isActive ? '' : 'line-through opacity-50'}`}>
                  {s.name}
                </p>
                <p className="text-xs text-slate-500">
                  {serviceCategories.find((c) => c.id === s.categoryId)?.name} · {s.estimatedDurationMinutes} min ·{' '}
                  {Object.keys(s.pricesByCategory ?? {}).length} tarif(s) catégorie ·{' '}
                  {(s.options ?? []).length} option(s)
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono tabular-nums font-semibold">
                  {formatXof(s.basePriceXof)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingService(s);
                    setServiceModalOpen(true);
                  }}
                  aria-label={`Modifier ${s.name}`}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-500 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Packages / Forfaits */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold">Forfaits &amp; packs combinés</h3>
          <button
            type="button"
            onClick={() => openPkgModal()}
            className="min-h-[38px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Forfait</span>
          </button>
        </div>
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
          {packages.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className={`font-medium truncate ${p.isActive ? '' : 'line-through opacity-50'}`}>
                  {p.name}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {p.serviceIds.map((sid) => services.find((s) => s.id === sid)?.name).filter(Boolean).join(' + ')}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono tabular-nums font-semibold">{formatXof(p.priceXof)}</span>
                <button
                  type="button"
                  onClick={() => openPkgModal(p)}
                  aria-label={`Modifier ${p.name}`}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-500 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {packages.length === 0 && (
            <p className="py-4 text-xs text-slate-500 text-center">Aucun forfait configuré.</p>
          )}
        </div>
      </section>

      <ServiceEditorModal
        open={serviceModalOpen}
        editing={editingService}
        onClose={() => setServiceModalOpen(false)}
        onSaved={onToast}
      />

      <ModalSheet
        open={pkgModalOpen}
        onClose={() => setPkgModalOpen(false)}
        title={editingPkg ? `Modifier ${editingPkg.name}` : 'Nouveau forfait'}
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
    </div>
  );
}
