import { KeyRound } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { findManagerByPin, recordManagerLogin } from '../../services/managerRepository';
import { ManagerPinDots } from './ManagerPinDots';
import { ManagerPinKeypad } from './ManagerPinKeypad';
import { ManagerProfileSelector } from './ManagerProfileSelector';

interface ManagerPinModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: (managerName: string) => void;
}

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

/**
 * Ouverture de session gérant par PIN à 5 chiffres : vérification
 * SHA-256 salée, compteur d'essais et verrouillage temporaire.
 * La présentation (sélecteur, pastilles, clavier) est déléguée à des
 * composants dédiés du même dossier (Phase 8).
 */
export function ManagerPinModal({ open, onClose, onUnlocked }: ManagerPinModalProps) {
  const { user, activeStationId, enterManagerSession } = useAuth();
  const { managers } = useStationData();

  const activeManagers = useMemo(() => managers.filter((m) => m.isActive), [managers]);
  const [selectedManagerId, setSelectedManagerId] = useState<string>('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (open) {
      setPin('');
      setError('');
      if (activeManagers.length === 1) {
        const onlyManager = activeManagers[0];
        if (onlyManager) setSelectedManagerId(onlyManager.id);
      } else if (selectedManagerId && !activeManagers.some((m) => m.id === selectedManagerId)) {
        setSelectedManagerId('');
      }
    }
  }, [open, activeManagers, selectedManagerId]);

  useEffect(() => {
    if (lockedUntilMs <= Date.now()) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [lockedUntilMs]);

  const remainingLockSec = Math.max(0, Math.ceil((lockedUntilMs - nowMs) / 1000));
  const isLocked = remainingLockSec > 0;

  const verifyEnteredPin = useCallback(
    async (entered: string) => {
      if (entered.length !== 5 || checking || isLocked) return;
      setChecking(true);
      setError('');
      try {
        const matched = await findManagerByPin(
          activeManagers,
          entered,
          selectedManagerId || undefined,
        );
        if (!matched) {
          const next = attempts + 1;
          setAttempts(next);
          setPin('');
          if (next >= MAX_ATTEMPTS) {
            setLockedUntilMs(Date.now() + LOCKOUT_MS);
            setNowMs(Date.now());
            setAttempts(0);
            setError('Trop de tentatives. Clavier verrouillé 30 secondes.');
          } else {
            setError(`Code PIN incorrect (${MAX_ATTEMPTS - next} essai(s) restant(s)).`);
          }
          return;
        }

        setAttempts(0);
        setLockedUntilMs(0);
        enterManagerSession(matched);
        if (activeStationId && user) {
          void recordManagerLogin(activeStationId, matched, user.uid);
        }
        setPin('');
        onUnlocked(matched.displayName);
        onClose();
      } catch {
        setError('Vérification impossible pour le moment.');
        setPin('');
      } finally {
        setChecking(false);
      }
    },
    [
      activeManagers,
      activeStationId,
      attempts,
      checking,
      enterManagerSession,
      isLocked,
      onClose,
      onUnlocked,
      selectedManagerId,
      user,
    ],
  );

  const pushDigit = useCallback(
    (d: string) => {
      if (checking || isLocked || pin.length >= 5) return;
      setError('');
      const next = pin + d;
      setPin(next);
      if (next.length === 5) {
        void verifyEnteredPin(next);
      }
    },
    [checking, isLocked, pin, verifyEnteredPin],
  );

  const popDigit = useCallback(() => {
    if (checking || isLocked) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }, [checking, isLocked]);

  const handleSelectManager = (id: string) => {
    setSelectedManagerId(id);
    setPin('');
    setError('');
  };

  const handleClearPin = () => {
    setPin('');
    setError('');
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        popDigit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, popDigit, pushDigit]);

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Accès Gérant (PIN 5 chiffres)"
      subtitle="Saisissez le code personnel à 5 chiffres pour ouvrir une session opérationnelle."
      maxWidthClass="max-w-md"
    >
      {activeManagers.length === 0 ? (
        <div className="py-6 text-center space-y-3">
          <KeyRound className="w-10 h-10 mx-auto text-slate-400" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Aucun gérant PIN actif
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Créez un profil gérant avec un code PIN à 5 chiffres depuis{' '}
            <strong>Équipe &amp; accès → Gérants (PIN)</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <ManagerProfileSelector
            activeManagers={activeManagers}
            selectedManagerId={selectedManagerId}
            onSelect={handleSelectManager}
          />

          <ManagerPinDots
            pinLength={pin.length}
            isLocked={isLocked}
            remainingLockSec={remainingLockSec}
            error={error}
            checking={checking}
          />

          <ManagerPinKeypad
            disabled={isLocked || checking}
            pinLength={pin.length}
            onDigit={pushDigit}
            onClear={handleClearPin}
            onDelete={popDigit}
          />
        </div>
      )}
    </ModalSheet>
  );
}
