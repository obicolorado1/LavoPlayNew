import { Pencil } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { vehicleDisplayLabel } from '../../lib/vehicleLabel';
import { listVehiclesByCustomer, saveVehicle } from '../../services/crmRepository';
import type { Vehicle, VehicleCategory } from '../../types/domain';

interface CustomerVehiclesSectionProps {
  stationId: string | null;
  customerId: string;
  vehicleCategories: VehicleCategory[];
  canManage: boolean;
  onToast: (msg: string) => void;
}

const inputCls =
  'w-full min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500';

/**
 * Véhicules enregistrés du client (A6, passe 2) : liste, ajout et
 * modification depuis la fiche client. Pas de suppression : les
 * règles Firestore n'autorisent que création et édition sur
 * `vehicles`. Les rôles sans droit d'écriture (laveur) voient la
 * liste en lecture seule.
 */
export function CustomerVehiclesSection({
  stationId,
  customerId,
  vehicleCategories,
  canManage,
  onToast,
}: CustomerVehiclesSectionProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [registration, setRegistration] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const activeCategories = useMemo(
    () => vehicleCategories.filter((c) => c.isActive),
    [vehicleCategories],
  );
  const effCategoryId = categoryId || activeCategories[0]?.id || '';
  const categoryOptions = useMemo(() => {
    if (effCategoryId && !activeCategories.some((c) => c.id === effCategoryId)) {
      const current = vehicleCategories.find((c) => c.id === effCategoryId);
      if (current) return [current, ...activeCategories];
    }
    return activeCategories;
  }, [activeCategories, effCategoryId, vehicleCategories]);

  const reload = useCallback(async () => {
    if (!stationId) {
      setVehicles([]);
      return;
    }
    setLoading(true);
    try {
      setVehicles(await listVehiclesByCustomer(stationId, customerId));
    } catch {
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, [stationId, customerId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const resetForm = () => {
    setEditingId(null);
    setBrand('');
    setModel('');
    setColor('');
    setRegistration('');
    setCategoryId('');
    setNotes('');
  };

  const startEdit = (v: Vehicle) => {
    setEditingId(v.id);
    setBrand(v.brand ?? '');
    setModel(v.model ?? '');
    setColor(v.color ?? '');
    setRegistration(v.registrationNumber ?? '');
    setCategoryId(v.vehicleCategoryId);
    setNotes(v.notes ?? '');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!stationId) return;
    if (!effCategoryId) {
      onToast('Sélectionnez une catégorie de véhicule.');
      return;
    }
    setSaving(true);
    try {
      await saveVehicle(stationId, {
        customerId,
        vehicleCategoryId: effCategoryId,
        registrationNumber: registration.trim().toUpperCase(),
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
        notes: notes.trim(),
        ...(editingId ? { id: editingId } : {}),
      });
      onToast(editingId ? 'Véhicule mis à jour.' : 'Véhicule enregistré pour ce client.');
      resetForm();
      await reload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Enregistrement du véhicule impossible.');
    } finally {
      setSaving(false);
    }
  };

  if (!stationId) return null;

  return (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        Véhicules enregistrés ({vehicles.length})
      </p>

      {loading ? (
        <p className="text-xs text-slate-500">Chargement des véhicules…</p>
      ) : vehicles.length === 0 ? (
        <p className="text-xs text-slate-500">Aucun véhicule enregistré pour ce client.</p>
      ) : (
        <div className="space-y-1.5">
          {vehicles.map((v) => {
            const row = (
              <>
                <span className="min-w-0">
                  <span className="block font-medium text-slate-900 dark:text-white truncate">
                    {vehicleDisplayLabel(v)}
                  </span>
                  <span className="block text-slate-500">
                    {vehicleCategories.find((c) => c.id === v.vehicleCategoryId)?.name || 'Catégorie'}
                    {v.registrationNumber ? <span className="font-mono"> · {v.registrationNumber}</span> : ''}
                    {v.visitCount ? <span> · {v.visitCount} visite{v.visitCount > 1 ? 's' : ''}</span> : ''}
                  </span>
                </span>
                {canManage && <Pencil className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
              </>
            );
            const rowCls =
              'w-full p-2.5 rounded-xl bg-slate-50 dark:bg-[#090D14] text-xs flex items-center justify-between gap-2 text-left';
            return canManage ? (
              <button key={v.id} type="button" onClick={() => startEdit(v)} className={`${rowCls} cursor-pointer`}>
                {row}
              </button>
            ) : (
              <div key={v.id} className={rowCls}>
                {row}
              </div>
            );
          })}
        </div>
      )}

      {canManage && (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-2.5 pt-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {editingId ? 'Modifier ce véhicule' : 'Ajouter un véhicule'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Marque (ex : Toyota)" className={inputCls} />
            <input type="text" value={model} onChange={(e) => setModel(e.target.value)} placeholder="Modèle (ex : RAV4)" className={inputCls} />
            <input type="text" value={color} onChange={(e) => setColor(e.target.value)} placeholder="Couleur" className={inputCls} />
            <input
              type="text"
              value={registration}
              onChange={(e) => setRegistration(e.target.value.toUpperCase())}
              placeholder="Immatriculation"
              className={`${inputCls} font-mono uppercase`}
            />
          </div>
          <select value={effCategoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputCls}>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — gabarit {c.sizeClass}
              </option>
            ))}
          </select>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Note (optionnel)" className={inputCls} />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[38px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {editingId ? 'Enregistrer les modifications' : 'Ajouter le véhicule'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
