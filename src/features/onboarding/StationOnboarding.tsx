import { KeyRound, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { slideUp } from '../../lib/motion';
import { getStationCreationAllowance } from '../../lib/saasPlans';
import { acceptInvitationAtomic } from '../../services/saasRepository';
import { createStationWithOwner, seedStationPreset } from '../../services/stationRepository';

interface StationOnboardingProps {
  onClose?: () => void;
}

export function StationOnboarding({ onClose }: StationOnboardingProps) {
  const { user, profile, userStations, pendingInviteCode, clearPendingInvite, refreshProfile } =
    useAuth();
  const [mode, setMode] = useState<'create' | 'join'>(pendingInviteCode ? 'join' : 'create');
  const ownedStations = userStations.filter((st) => st.ownerId === user?.uid);
  const creationAllowance = getStationCreationAllowance(ownedStations);

  // Create form
  const [name, setName] = useState('Station Éclat Cocody');
  const [city, setCity] = useState('Abidjan');
  const [commune, setCommune] = useState('Cocody Angré');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('+225 ');
  const [openingHours] = useState('07h30 - 20h00');
  const [queueAlertMinutes, setQueueAlertMinutes] = useState(20);
  const [includePreset, setIncludePreset] = useState(true);

  // Join form
  const [inviteCode, setInviteCode] = useState(pendingInviteCode || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || name.trim().length < 2) {
      setError('Veuillez saisir le nom commercial de la station.');
      return;
    }
    if (!creationAllowance.allowed) {
      setError(creationAllowance.reason);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const stationId = await createStationWithOwner(user, profile?.stationIds ?? [], {
        name,
        city,
        commune,
        address,
        phone,
        openingHours,
        queueAlertMinutes,
      });
      if (includePreset) {
        await seedStationPreset(stationId, false);
      }
      await refreshProfile();
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || inviteCode.trim().length < 6) {
      setError("Veuillez saisir un code d'invitation valide.");
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await acceptInvitationAtomic(user, profile?.stationIds ?? [], inviteCode);
      clearPendingInvite();
      await refreshProfile();
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'accepter l'invitation.");
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="animate"
      className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 lg:p-8 shadow-xl space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
            Espace multi-stations
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {mode === 'create' ? 'Créez votre station' : 'Rejoindre une station'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'create'
              ? 'Démarrez avec 14 jours d’essai gratuit complet.'
              : 'Saisissez le code d’invitation transmis par votre gérant.'}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
          >
            Fermer
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#090D14]">
        <button
          type="button"
          onClick={() => {
            setMode('create');
            setError('');
          }}
          className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            mode === 'create'
              ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nouvelle station</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('join');
            setError('');
          }}
          className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            mode === 'join'
              ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Code d’invitation</span>
        </button>
      </div>

      {mode === 'create' ? (
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Nom commercial
            </span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Ville</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Commune</span>
              <input
                type="text"
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Téléphone</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Alerte attente (min)
              </span>
              <input
                type="number"
                min={5}
                max={120}
                value={queueAlertMinutes}
                onChange={(e) => setQueueAlertMinutes(Number(e.target.value) || 20)}
                className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Adresse / Repère</span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Boulevard Latrille, carrefour…"
              className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={includePreset}
              onChange={(e) => setIncludePreset(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-sky-600"
            />
            <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Préconfigurer un catalogue Côte d’Ivoire
              </strong>{' '}
              — 5 catégories véhicules, 5 prestations FCFA, 1 forfait, 4 baies et 5 laveurs.
            </span>
          </label>

          {!creationAllowance.allowed && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              {creationAllowance.reason}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !creationAllowance.allowed}
            className="w-full min-h-[48px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold cursor-pointer"
          >
            {submitting
              ? 'Création en cours…'
              : creationAllowance.allowed
                ? 'Lancer ma station (Essai 14j)'
                : `Quota multi-stations atteint (${creationAllowance.ownedCount}/${creationAllowance.maxAllowed})`}
          </button>
        </form>
      ) : (
        <form onSubmit={(e) => void handleJoin(e)} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Code d’invitation
            </span>
            <input
              type="text"
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="INV-XXXX-XXXX"
              className="mt-1.5 w-full min-h-[48px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-base font-mono tracking-wider uppercase"
            />
          </label>
          <p className="text-xs text-slate-500">
            Connecté en tant que <strong>{user?.email}</strong>. Si l’invitation est nominative,
            elle doit correspondre à cette adresse.
          </p>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {submitting ? 'Vérification…' : 'Rejoindre la station'}
          </button>
        </form>
      )}
    </motion.div>
  );

  if (onClose) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
        {content}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 lg:p-8 bg-[#F8FAFC] dark:bg-[#090D14]">
      {content}
    </div>
  );
}
