import type { FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import type { UserRole } from '../../types/domain';

interface InviteCodeModalProps {
  open: boolean;
  email: string;
  onEmailChange: (value: string) => void;
  role: Exclude<UserRole, 'OWNER'>;
  onRoleChange: (role: Exclude<UserRole, 'OWNER'>) => void;
  creating: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

/** Génération d'un lien/code d'invitation collaborateur. */
export function InviteCodeModal({
  open,
  email,
  onEmailChange,
  role,
  onRoleChange,
  creating,
  onClose,
  onSubmit,
}: InviteCodeModalProps) {
  return (
    <ModalSheet open={open} onClose={onClose} title="Inviter un collaborateur">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="text-xs font-medium text-slate-500">
            E-mail Google (optionnel — laisser vide pour un lien ouvert)
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="collegue@gmail.com"
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Rôle attribué</span>
          <select
            value={role}
            onChange={(e) => onRoleChange(e.target.value as Exclude<UserRole, 'OWNER'>)}
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option value="MANAGER">Gérant (pilotage complet hors facturation)</option>
            <option value="RECEPTIONIST">Réceptionniste (tickets, clients, caisse)</option>
            <option value="WASHER">Laveur (file et baies uniquement)</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={creating}
          className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          {creating ? 'Création…' : 'Générer le lien d’invitation'}
        </button>
      </form>
    </ModalSheet>
  );
}
