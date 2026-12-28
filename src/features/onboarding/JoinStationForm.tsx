import type { FormEvent } from 'react';

interface JoinStationFormProps {
  inviteCode: string;
  onInviteCodeChange: (value: string) => void;
  userEmail: string | null | undefined;
  error: string;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
}

/** Formulaire de jonction à une station via code d'invitation. */
export function JoinStationForm({
  inviteCode,
  onInviteCodeChange,
  userEmail,
  error,
  submitting,
  onSubmit,
}: JoinStationFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Code d’invitation
        </span>
        <input
          type="text"
          required
          value={inviteCode}
          onChange={(e) => onInviteCodeChange(e.target.value.toUpperCase())}
          placeholder="INV-XXXX-XXXX"
          className="mt-1.5 w-full min-h-[48px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-base font-mono tracking-wider uppercase"
        />
      </label>
      <p className="text-xs text-slate-500">
        Connecté en tant que <strong>{userEmail}</strong>. Si l’invitation est nominative,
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
  );
}
