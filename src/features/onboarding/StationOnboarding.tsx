import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { slideUp } from '../../lib/motion';
import { getStationCreationAllowance } from '../../lib/saasPlans';
import { acceptInvitationAtomic } from '../../services/saasRepository';
import { createStationWithOwner, seedStationPreset } from '../../services/stationRepository';
import { CreateStationForm } from './CreateStationForm';
import { JoinStationForm } from './JoinStationForm';
import { OnboardingModeSwitcher, type OnboardingMode } from './OnboardingModeSwitcher';

interface StationOnboardingProps {
  onClose?: () => void;
}

/**
 * Onboarding multi-stations : création d'une nouvelle station (avec
 * préconfiguration optionnelle) ou jonction par code d'invitation.
 * Utilisé en plein écran (aucune station) ou en modale (ajout).
 * Les formulaires vivent dans des composants dédiés (Phase 8).
 */
export function StationOnboarding({ onClose }: StationOnboardingProps) {
  const { user, profile, userStations, pendingInviteCode, clearPendingInvite, refreshProfile } =
    useAuth();
  const [mode, setMode] = useState<OnboardingMode>(pendingInviteCode ? 'join' : 'create');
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

  const handleSelectMode = (next: OnboardingMode) => {
    setMode(next);
    setError('');
  };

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

      <OnboardingModeSwitcher mode={mode} onSelectMode={handleSelectMode} />

      {mode === 'create' ? (
        <CreateStationForm
          name={name}
          onNameChange={setName}
          city={city}
          onCityChange={setCity}
          commune={commune}
          onCommuneChange={setCommune}
          phone={phone}
          onPhoneChange={setPhone}
          queueAlertMinutes={queueAlertMinutes}
          onQueueAlertMinutesChange={setQueueAlertMinutes}
          address={address}
          onAddressChange={setAddress}
          includePreset={includePreset}
          onIncludePresetChange={setIncludePreset}
          creationAllowance={creationAllowance}
          error={error}
          submitting={submitting}
          onSubmit={(e) => void handleCreate(e)}
        />
      ) : (
        <JoinStationForm
          inviteCode={inviteCode}
          onInviteCodeChange={setInviteCode}
          userEmail={user?.email}
          error={error}
          submitting={submitting}
          onSubmit={(e) => void handleJoin(e)}
        />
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
