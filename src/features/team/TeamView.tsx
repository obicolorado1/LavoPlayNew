import { Check, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { getEmployeeCompletedToday } from '../../lib/format';
import { getEffectiveLimits } from '../../lib/saasPlans';
import { saveEmployee, updateEmployeeStatus } from '../../services/catalogRepository';
import { EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';
import type { Employee, EmployeeStatus } from '../../types/domain';
import { ManagersPinTab } from '../managers/ManagersPinTab';
import { TeamAccessTab } from './TeamAccessTab';

export function TeamView({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId, role, isManagerMode } = useAuth();
  const { station, employees, services } = useStationData();
  const isOwnerSession = role === 'OWNER' && !isManagerMode;
  const [section, setSection] = useState<'washers' | 'managers' | 'access'>('washers');
  const [editing, setEditing] = useState<Employee | null>(null);
  const [creating, setCreating] = useState(false);

  const limits = getEffectiveLimits(station);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [maxConcurrent, setMaxConcurrent] = useState(1);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    if (employees.filter((e) => e.isActive).length >= limits.maxEmployees) {
      onToast(`Quota atteint (${limits.maxEmployees} laveurs). Passez au forfait supérieur.`);
      return;
    }
    setEditing(null);
    setFirstName('');
    setLastName('');
    setPhone('+225 ');
    setPhotoUrl('');
    setMaxConcurrent(1);
    setSkillIds(services.slice(0, 2).map((s) => s.id));
    setCreating(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setFirstName(emp.firstName);
    setLastName(emp.lastName);
    setPhone(emp.phone || '');
    setPhotoUrl(emp.photoUrl || '');
    setMaxConcurrent(emp.maxConcurrentAssignments);
    setSkillIds(emp.skillServiceIds);
    setCreating(true);
  };

  const toggleSkill = (sid: string) => {
    setSkillIds((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid],
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId || !firstName.trim()) return;
    setSaving(true);
    try {
      await saveEmployee(activeStationId, {
        id: editing?.id,
        firstName,
        lastName: lastName || '—',
        phone,
        photoUrl: photoUrl.trim(),
        skillServiceIds: skillIds,
        maxConcurrentAssignments: maxConcurrent,
        isActive: editing ? editing.isActive : true,
      });
      onToast(editing ? 'Profil laveur mis à jour.' : 'Nouveau laveur ajouté.');
      setCreating(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (emp: Employee, status: EmployeeStatus) => {
    if (!activeStationId) return;
    await updateEmployeeStatus(activeStationId, emp.id, status);
    onToast(`${emp.firstName} → ${EMPLOYEE_STATUS_META[status].label}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Équipe &amp; accès
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {employees.filter((e) => e.status === 'AVAILABLE').length} disponible(s) ·{' '}
            {employees.filter((e) => e.status === 'BUSY').length} en mission · quota{' '}
            <span className="font-mono tabular-nums">{employees.filter((e) => e.isActive).length}/{limits.maxEmployees}</span>
          </p>
        </div>
        {section === 'washers' && (
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un laveur</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSection('washers')}
          className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
            section === 'washers'
              ? 'bg-slate-900 dark:bg-sky-600 text-white'
              : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Laveurs &amp; compétences
        </button>
        {isOwnerSession && (
          <button
            type="button"
            onClick={() => setSection('managers')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
              section === 'managers'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Gérants (PIN)
          </button>
        )}
        {isOwnerSession && (
          <button
            type="button"
            onClick={() => setSection('access')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
              section === 'access'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Accès &amp; rôles (SaaS)
          </button>
        )}
      </div>

      {section === 'managers' && isOwnerSession ? (
        <ManagersPinTab onToast={onToast} />
      ) : section === 'access' && isOwnerSession ? (
        <TeamAccessTab onToast={onToast} />
      ) : (
      <>
      <div className="grid md:grid-cols-2 gap-4">
        {employees.map((emp) => {
          const meta = EMPLOYEE_STATUS_META[emp.status];
          const skillNames = emp.skillServiceIds
            .map((sid) => services.find((s) => s.id === sid)?.name)
            .filter(Boolean);
          return (
            <div
              key={emp.id}
              className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {emp.photoUrl ? (
                    <img
                      src={emp.photoUrl}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="h-10 w-10 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 inline-flex items-center justify-center text-xs font-bold shrink-0">
                      {emp.firstName.charAt(0)}
                      {emp.lastName.charAt(0)}
                    </span>
                  )}
                  <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                    {emp.firstName} {emp.lastName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {emp.phone || 'Sans téléphone'} · {getEmployeeCompletedToday(emp)} lavage(s) aujourd’hui
                  </p>
                  </div>
                </div>
                <span className={`text-xs font-semibold shrink-0 ${meta.textClass}`}>
                  {meta.label}
                </span>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Compétences : </span>
                {skillNames.length > 0 ? skillNames.join(' · ') : 'Aucune compétence assignée'}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex gap-1.5">
                  {(['AVAILABLE', 'BREAK', 'ABSENT'] as EmployeeStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={emp.status === 'BUSY' && st === 'AVAILABLE'}
                      onClick={() => void handleStatus(emp, st)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium border cursor-pointer disabled:opacity-40 ${
                        emp.status === st
                          ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {EMPLOYEE_STATUS_META[st].label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(emp)}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Modifier
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ModalSheet
        open={creating}
        onClose={() => setCreating(false)}
        title={editing ? `Modifier ${editing.firstName}` : 'Nouveau laveur'}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Prénom</span>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Nom</span>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Téléphone</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Affectations simultanées max</span>
              <input
                type="number"
                min={1}
                max={3}
                value={maxConcurrent}
                onChange={(e) => setMaxConcurrent(Number(e.target.value) || 1)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Photo du laveur (URL)</span>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://… (vide = initiales)"
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
            {photoUrl.trim() && (
              <img
                src={photoUrl.trim()}
                alt="Aperçu de la photo du laveur"
                className="mt-2 h-14 w-14 rounded-full object-cover"
              />
            )}
          </label>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">
              Prestations maîtrisées (utilisées par le moteur d’affectation)
            </p>
            <div className="space-y-1.5">
              {services.map((srv) => {
                const checked = skillIds.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => toggleSkill(srv.id)}
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-sm cursor-pointer ${
                      checked
                        ? 'border-sky-500 bg-sky-500/10 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate">{srv.name}</span>
                    {checked && <Check className="w-4 h-4 text-sky-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>
      </ModalSheet>
      </>
      )}
    </div>
  );
}
