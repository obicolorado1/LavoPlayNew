import { Delete, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { findManagerByPin, recordManagerLogin } from '../../services/managerRepository';

interface ManagerPinModalProps {
  open: boolean;
  onClose: () => void;
  onUnlocked: (managerName: string) => void;
}

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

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
        setSelectedManagerId(activeManagers[0].id);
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
          {/* Optional profile selector */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Profil (optionnel)
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedManagerId('');
                  setPin('');
                  setError('');
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                  selectedManagerId === ''
                    ? 'border-sky-500 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Auto (tous)
              </button>
              {activeManagers.map((mgr) => (
                <button
                  key={mgr.id}
                  type="button"
                  onClick={() => {
                    setSelectedManagerId(mgr.id);
                    setPin('');
                    setError('');
                  }}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    selectedManagerId === mgr.id
                      ? 'border-sky-500 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{mgr.displayName}</span>
                </button>
              ))}
            </div>
          </div>

          {/* PIN Dots */}
          <div className="py-2 flex flex-col items-center gap-3">
            <div className="flex items-center gap-3.5">
              {[0, 1, 2, 3, 4].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border-2 transition-all ${
                      filled
                        ? 'bg-sky-500 border-sky-500 scale-110'
                        : 'border-slate-300 dark:border-slate-600 bg-transparent'
                    }`}
                  />
                );
              })}
            </div>

            {isLocked ? (
              <p className="text-xs font-medium text-rose-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Verrouillé · réessayez dans {remainingLockSec} s</span>
              </p>
            ) : error ? (
              <p className="text-xs font-medium text-rose-500 text-center">{error}</p>
            ) : checking ? (
              <p className="text-xs text-sky-500 font-medium">Vérification…</p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>PIN chiffré (SHA-256) · verrouillage auto</span>
              </p>
            )}
          </div>

          {/* Tactile Keypad */}
          <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
            {DIGITS.map((d) => (
              <button
                key={d}
                type="button"
                disabled={isLocked || checking}
                onClick={() => pushDigit(d)}
                className="min-h-[58px] rounded-2xl bg-slate-100 dark:bg-[#0B111D] hover:bg-slate-200 dark:hover:bg-slate-800 active:scale-[0.96] border border-slate-200/80 dark:border-slate-800 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-40"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              disabled={isLocked || checking || pin.length === 0}
              onClick={() => {
                setPin('');
                setError('');
              }}
              className="min-h-[58px] rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
            >
              Effacer
            </button>
            <button
              type="button"
              disabled={isLocked || checking}
              onClick={() => pushDigit('0')}
              className="min-h-[58px] rounded-2xl bg-slate-100 dark:bg-[#0B111D] hover:bg-slate-200 dark:hover:bg-slate-800 active:scale-[0.96] border border-slate-200/80 dark:border-slate-800 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-40"
            >
              0
            </button>
            <button
              type="button"
              disabled={isLocked || checking || pin.length === 0}
              onClick={popDigit}
              aria-label="Supprimer le dernier chiffre"
              className="min-h-[58px] rounded-2xl border border-slate-200/80 dark:border-slate-800 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.96] cursor-pointer disabled:opacity-40"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </ModalSheet>
  );
}
