import { ROLE_LABEL } from '../../services/washWorkflowService';
import type { StationMember, UserRole } from '../../types/domain';

interface StationMembersListProps {
  members: StationMember[];
  currentUserId: string | undefined;
  isOwner: boolean;
  onMemberChange: (member: StationMember, role: UserRole, status: 'ACTIVE' | 'INACTIVE') => void;
}

/** Membres de la station : rôle et activation éditables par le propriétaire. */
export function StationMembersList({
  members,
  currentUserId,
  isOwner,
  onMemberChange,
}: StationMembersListProps) {
  return (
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
            {isOwner && m.userId !== currentUserId && m.role !== 'OWNER' ? (
              <div className="flex items-center gap-2">
                <select
                  value={m.role}
                  onChange={(e) =>
                    void onMemberChange(m, e.target.value as UserRole, m.status)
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
                    void onMemberChange(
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
  );
}
