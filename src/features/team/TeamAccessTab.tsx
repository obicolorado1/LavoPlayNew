import { Copy, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime } from '../../lib/format';
import { getEffectiveLimits } from '../../lib/saasPlans';
import {
  createInvitation,
  listStationInvitations,
  revokeInvitation,
  updateMemberRoleStatus,
} from '../../services/saasRepository';
import { ROLE_LABEL } from '../../services/washWorkflowService';
import type { StationInvitation, StationMember, UserRole } from '../../types/domain';

export function TeamAccessTab({ onToast }: { onToast: (msg: string) => void }) {
  const { user, profile, role: currentRole, activeStationId } = useAuth();
  const { station, members } = useStationData();
  const [invitations, setInvitations] = useState<StationInvitation[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<UserRole, 'OWNER'>>('RECEPTIONIST');
  const [creating, setCreating] = useState(false);

  const limits = getEffectiveLimits(station);
  const activeMembersCount = members.filter((m) => m.status === 'ACTIVE').length;
  const isOwner = currentRole === 'OWNER';

  const loadInvites = async () => {
    if (!activeStationId) return;
    try {
      const rows = await listStationInvitations(activeStationId);
      setInvitations(rows);
    } catch {
      setInvitations([]);
    }
  };

  useEffect(() => {
    void loadInvites();
  }, [activeStationId]);

  const handleCreateInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId || !station || !user) return;
    if (activeMembersCount >= limits.maxMembers) {
      onToast(`Quota atteint (${limits.maxMembers} comptes). Passez au forfait supérieur.`);
      return;
    }
    setCreating(true);
    try {
      const inv = await createInvitation({
        stationId: activeStationId,
        stationName: station.name,
        email: inviteEmail,
        role: inviteRole,
        invitedBy: user.uid,
        invitedByName: profile?.displayName || 'Propriétaire',
      });
      const link = `${window.location.origin}/?invite=${inv.code}`;
      try {
        await navigator.clipboard.writeText(link);
        onToast(`Invitation ${inv.code} créée et lien copié !`);
      } catch {
        onToast(`Invitation ${inv.code} créée.`);
      }
      setInviteEmail('');
      setModalOpen(false);
      await loadInvites();
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (code: string) => {
    const link = `${window.location.origin}/?invite=${code}`;
    try {
      await navigator.clipboard.writeText(link);
      onToast('Lien d’invitation copié.');
    } catch {
      onToast(`Code : ${code}`);
    }
  };

  const handleMemberChange = async (
    member: StationMember,
    nextRole: UserRole,
    nextStatus: 'ACTIVE' | 'INACTIVE',
  ) => {
    if (!activeStationId || !user || !isOwner) return;
    await updateMemberRoleStatus({
      stationId: activeStationId,
      member,
      role: nextRole,
      status: nextStatus,
      actorId: user.uid,
      actorName: profile?.displayName || 'Propriétaire',
    });
    onToast(`Accès de ${member.displayName} mis à jour.`);
  };

  const pendingInvites = invitations.filter((i) => i.status === 'PENDING');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {activeMembersCount} / {limits.maxMembers}
            </span>{' '}
            compte(s) collaborateur(s) actif(s)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Inviter un collaborateur</span>
        </button>
      </div>

      {/* Active Members */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-display text-base font-semibold">Membres de la station</h3>
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
          {members.map((m) => (
            <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className={`text-sm font-semibold truncate ${m.status === 'INACTIVE' ? 'opacity-50 line-through' : ''}`}>
                  {m.displayName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {m.email || 'Compte Google vérifié'} · {ROLE_LABEL[m.role]}
                </p>
              </div>
              {isOwner && m.userId !== user?.uid && m.role !== 'OWNER' ? (
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    onChange={(e) =>
                      void handleMemberChange(m, e.target.value as UserRole, m.status)
                    }
                    className="min-h-[36px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <option value="MANAGER">Gérant</option>
                    <option value="RECEPTIONIST">Réceptionniste</option>
                    <option value="WASHER">Laveur</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      void handleMemberChange(
                        m,
                        m.role,
                        m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                      )
                    }
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                      m.status === 'ACTIVE'
                        ? 'border-rose-500/40 text-rose-500 hover:bg-rose-500/10'
                        : 'border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'
                    }`}
                  >
                    {m.status === 'ACTIVE' ? 'Suspendre' : 'Réactiver'}
                  </button>
                </div>
              ) : (
                <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
                  {ROLE_LABEL[m.role]}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Pending Invitations */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-display text-base font-semibold">
          Invitations en attente ({pendingInvites.length})
        </h3>
        {pendingInvites.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune invitation en cours.</p>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
            {pendingInvites.map((inv) => (
              <div key={inv.code} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white">
                    {inv.code} · <span className="font-sans text-sky-500">{ROLE_LABEL[inv.role]}</span>
                  </p>
                  <p className="text-slate-500">
                    {inv.email ? inv.email : 'Lien ouvert à tout compte Google'} · expire le{' '}
                    {formatDateTime(inv.expiresAtMs)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void copyLink(inv.code)}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1.5 font-medium cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copier lien</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!activeStationId || !user) return;
                      await revokeInvitation(
                        activeStationId,
                        inv.code,
                        user.uid,
                        profile?.displayName || 'Gérant',
                      );
                      onToast('Invitation révoquée.');
                      await loadInvites();
                    }}
                    aria-label="Révoquer"
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-rose-500/30 text-rose-500 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ModalSheet open={modalOpen} onClose={() => setModalOpen(false)} title="Inviter un collaborateur">
        <form onSubmit={(e) => void handleCreateInvite(e)} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">
              E-mail Google (optionnel — laisser vide pour un lien ouvert)
            </span>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="collegue@gmail.com"
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Rôle attribué</span>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Exclude<UserRole, 'OWNER'>)}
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
    </div>
  );
}
