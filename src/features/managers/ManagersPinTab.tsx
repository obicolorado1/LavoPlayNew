import { Check, KeyRound, PauseCircle, PlayCircle, Plus, Shield } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime } from '../../lib/format';
import {
  ALL_PERMISSIONS_TRUE,
  MANAGER_PERMISSION_LIST,
  MANAGER_PRESETS,
} from '../../lib/managerPermissions';
import { isValidFiveDigitPin } from '../../lib/pinCrypto';
import { createStationManager, updateStationManager } from '../../services/managerRepository';
import type { ManagerPermissionKey, ManagerPermissions, StationManager } from '../../types/domain';

export function ManagersPinTab({ onToast }: { onToast: (msg: string) => void }) {
  const { user, activeStationId, actorDisplayName } = useAuth();
  const { managers } = useStationData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StationManager | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('+225 ');
  const [jobTitle, setJobTitle] = useState('Gérant de station');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [permissions, setPermissions] = useState<ManagerPermissions>({ ...ALL_PERMISSIONS_TRUE });
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setDisplayName('');
    setPhone('+225 ');
    setJobTitle(MANAGER_PRESETS.FULL.jobTitle);
    setPin('');
    setPinConfirm('');
    setPermissions({ ...MANAGER_PRESETS.FULL.permissions });
    setIsActive(true);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (mgr: StationManager) => {
    setEditing(mgr);
    setDisplayName(mgr.displayName);
    setPhone(mgr.phone || '+225 ');
    setJobTitle(mgr.jobTitle);
    setPin('');
    setPinConfirm('');
    setPermissions({ ...mgr.permissions });
    setIsActive(mgr.isActive);
    setError('');
    setModalOpen(true);
  };

  const applyPreset = (key: 'FULL' | 'SHIFT_LEAD' | 'CASHIER') => {
    setJobTitle(MANAGER_PRESETS[key].jobTitle);
    setPermissions({ ...MANAGER_PRESETS[key].permissions });
  };

  const togglePerm = (key: ManagerPermissionKey) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId || !user) return;
    setError('');

    const cleanName = displayName.trim();
    if (!cleanName) {
      setError('Indiquez le nom du gérant.');
      return;
    }

    const pinTrim = pin.trim();
    if (!editing && !isValidFiveDigitPin(pinTrim)) {
      setError('Le code PIN doit comporter exactement 5 chiffres.');
      return;
    }
    if (pinTrim.length > 0) {
      if (!isValidFiveDigitPin(pinTrim)) {
        setError('Le code PIN doit comporter exactement 5 chiffres.');
        return;
      }
      if (pinTrim !== pinConfirm.trim()) {
        setError('La confirmation du code PIN ne correspond pas.');
        return;
      }
    }

    setSaving(true);
    try {
      if (editing) {
        await updateStationManager({
          stationId: activeStationId,
          managerId: editing.id,
          displayName: cleanName,
          phone,
          jobTitle: jobTitle.trim() || 'Gérant de station',
          permissions,
          isActive,
          newPin: pinTrim || undefined,
          actorId: user.uid,
          actorName: actorDisplayName,
        });
        onToast(`Profil gérant "${cleanName}" mis à jour.`);
      } else {
        await createStationManager({
          stationId: activeStationId,
          displayName: cleanName,
          phone,
          jobTitle: jobTitle.trim() || 'Gérant de station',
          pin: pinTrim,
          permissions,
          actorId: user.uid,
          actorName: actorDisplayName,
        });
        onToast(`Gérant "${cleanName}" créé avec code PIN à 5 chiffres.`);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const quickToggleActive = async (mgr: StationManager) => {
    if (!activeStationId || !user) return;
    await updateStationManager({
      stationId: activeStationId,
      managerId: mgr.id,
      displayName: mgr.displayName,
      phone: mgr.phone,
      jobTitle: mgr.jobTitle,
      permissions: mgr.permissions,
      isActive: !mgr.isActive,
      actorId: user.uid,
      actorName: actorDisplayName,
    });
    onToast(
      mgr.isActive
        ? `Accès PIN suspendu pour ${mgr.displayName}.`
        : `Accès PIN réactivé pour ${mgr.displayName}.`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-sky-500" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Gérants par code PIN (5 chiffres)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            En tant que propriétaire, vous gardez l’administration totale. Vos gérants ouvrent leur
            quart sur l’appareil de la station avec un PIN à 5 chiffres et n’accèdent qu’aux modules
            que vous autorisez. Le retour en mode Propriétaire demande votre confirmation Google.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau gérant</span>
        </button>
      </div>

      {managers.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <Shield className="w-9 h-9 mx-auto text-slate-400" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Aucun gérant configuré
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Ajoutez un gérant complet, un chef de piste ou un responsable caisse avec un code PIN
            à 5 chiffres.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {managers.map((mgr) => {
            const grantedCount = MANAGER_PERMISSION_LIST.filter(
              (p) => mgr.permissions?.[p.key],
            ).length;
            return (
              <div
                key={mgr.id}
                className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                      {mgr.displayName}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {mgr.jobTitle} · {mgr.phone || 'Sans téléphone'}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      mgr.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                    }`}
                  >
                    {mgr.isActive ? 'Actif' : 'Suspendu'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 py-2.5 border-y border-slate-100 dark:border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Droits accordés</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {grantedCount} / {MANAGER_PERMISSION_LIST.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">Dernier accès PIN</span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {mgr.lastLoginAtMs ? formatDateTime(mgr.lastLoginAtMs) : 'Jamais'}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {MANAGER_PERMISSION_LIST.filter((p) => mgr.permissions?.[p.key])
                    .map((p) => p.label)
                    .join(' · ') || 'Aucune permission'}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void quickToggleActive(mgr)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                      mgr.isActive
                        ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
                        : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                    }`}
                  >
                    {mgr.isActive ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>Suspendre</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Réactiver</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(mgr)}
                    className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Modifier / PIN
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier ${editing.displayName}` : 'Nouveau gérant (PIN 5 chiffres)'}
        subtitle="Les permissions s’appliquent instantanément dès l’enregistrement."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-medium">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Nom complet</span>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex : Kouamé Yao"
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Fonction / titre</span>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Téléphone (optionnel)</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B111D] border border-slate-200 dark:border-slate-800">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">
                {editing ? 'Nouveau PIN 5 chiffres (optionnel)' : 'Code PIN (5 chiffres)'}
              </span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={5}
                required={!editing}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder="•••••"
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-base font-mono tracking-[0.35em]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Confirmer le PIN</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={5}
                required={!editing || pin.length > 0}
                value={pinConfirm}
                onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder="•••••"
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-base font-mono tracking-[0.35em]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">Modèles rapides de rôle</span>
              <div className="flex flex-wrap gap-1.5">
                {(['FULL', 'SHIFT_LEAD', 'CASHIER'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-500 cursor-pointer"
                  >
                    {MANAGER_PRESETS[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-1.5">
              {MANAGER_PERMISSION_LIST.map((perm) => {
                const checked = Boolean(permissions[perm.key]);
                return (
                  <button
                    key={perm.key}
                    type="button"
                    onClick={() => togglePerm(perm.key)}
                    className={`p-2.5 rounded-xl border text-left flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                      checked
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {perm.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {perm.description}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        checked
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {saving
              ? 'Enregistrement…'
              : editing
              ? 'Enregistrer les modifications'
              : 'Créer le gérant'}
          </button>
        </form>
      </ModalSheet>
    </div>
  );
}
