import { Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { getEffectiveLimits } from '../../lib/saasPlans';
import {
  createInvitation,
  listStationInvitations,
  revokeInvitation,
  updateMemberRoleStatus,
} from '../../services/saasRepository';
import type { StationInvitation, StationMember, UserRole } from '../../types/domain';
import { InviteCodeModal } from './InviteCodeModal';
import { PendingInvitationsList } from './PendingInvitationsList';
import { StationMembersList } from './StationMembersList';

/**
 * Accès & rôles SaaS : membres actifs de la station (édition par le
 * propriétaire), invitations en attente et génération de nouveaux
 * liens. Présentation déléguée à StationMembersList,
 * PendingInvitationsList et InviteCodeModal (Phase 8).
 */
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

  const handleRevoke = async (inv: StationInvitation) => {
    if (!activeStationId || !user) return;
    await revokeInvitation(
      activeStationId,
      inv.code,
      user.uid,
      profile?.displayName || 'Gérant',
    );
    onToast('Invitation révoquée.');
    await loadInvites();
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

      <StationMembersList
        members={members}
        currentUserId={user?.uid}
        isOwner={isOwner}
        onMemberChange={(m, r, s) => void handleMemberChange(m, r, s)}
      />

      <PendingInvitationsList
        invitations={pendingInvites}
        onCopyLink={(code) => void copyLink(code)}
        onRevoke={(inv) => void handleRevoke(inv)}
      />

      <InviteCodeModal
        open={modalOpen}
        email={inviteEmail}
        onEmailChange={setInviteEmail}
        role={inviteRole}
        onRoleChange={setInviteRole}
        creating={creating}
        onClose={() => setModalOpen(false)}
        onSubmit={(e) => void handleCreateInvite(e)}
      />
    </div>
  );
}
