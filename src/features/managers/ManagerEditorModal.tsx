import { useEffect, useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { ALL_PERMISSIONS_TRUE, MANAGER_PRESETS } from '../../lib/managerPermissions';
import { isValidFiveDigitPin } from '../../lib/pinCrypto';
import { createStationManager, updateStationManager } from '../../services/managerRepository';
import type { ManagerPermissionKey, ManagerPermissions, StationManager } from '../../types/domain';
import { ManagerPermissionsPicker } from './ManagerPermissionsPicker';

interface ManagerEditorModalProps {
  open: boolean;
  editing: StationManager | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

/** Création/édition d'un gérant PIN : identité, PIN 5 chiffres, permissions. */
export function ManagerEditorModal({ open, editing, onClose, onToast }: ManagerEditorModalProps) {
  const { user, activeStationId, actorDisplayName } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('+225 ');
  const [jobTitle, setJobTitle] = useState('Gérant de station');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [permissions, setPermissions] = useState<ManagerPermissions>({ ...ALL_PERMISSIONS_TRUE });
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Amorçage du formulaire à chaque ouverture (création ou édition).
  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDisplayName(editing.displayName);
      setPhone(editing.phone || '+225 ');
      setJobTitle(editing.jobTitle);
      setPermissions({ ...editing.permissions });
      setIsActive(editing.isActive);
    } else {
      setDisplayName('');
      setPhone('+225 ');
      setJobTitle(MANAGER_PRESETS.FULL.jobTitle);
      setPermissions({ ...MANAGER_PRESETS.FULL.permissions });
      setIsActive(true);
    }
    setPin('');
    setPinConfirm('');
    setError('');
  }, [open, editing]);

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
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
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

          <ManagerPermissionsPicker
            permissions={permissions}
            onTogglePerm={togglePerm}
            onApplyPreset={applyPreset}
          />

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
  );
}
