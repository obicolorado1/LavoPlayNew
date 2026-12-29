import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { getEffectiveLimits } from '../../lib/saasPlans';
import { saveEmployee, updateEmployeeStatus } from '../../services/catalogRepository';
import { EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';
import type { Employee, EmployeeStatus } from '../../types/domain';
import { ManagersPinTab } from '../managers/ManagersPinTab';
import { EmployeeEditorModal } from './EmployeeEditorModal';
import { TeamAccessTab } from './TeamAccessTab';
import { TeamHeader, type TeamSection } from './TeamHeader';
import { WashersGrid } from './WashersGrid';

/**
 * Équipe & accès : laveurs et compétences, gérants PIN et accès SaaS
 * (ces deux derniers onglets réservés au propriétaire). L'état du
 * formulaire laveur et les actions vivent ici ; la présentation est
 * déléguée à TeamHeader, WashersGrid et EmployeeEditorModal (Phase 8).
 */
export function TeamView({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId, role, isManagerMode } = useAuth();
  const { station, employees, services } = useStationData();
  const isOwnerSession = role === 'OWNER' && !isManagerMode;
  const [section, setSection] = useState<TeamSection>('washers');
  const [editing, setEditing] = useState<Employee | null>(null);
  const [creating, setCreating] = useState(false);

  const limits = getEffectiveLimits(station);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [maxConcurrent, setMaxConcurrent] = useState(1);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [skillLevels, setSkillLevels] = useState<Record<string, number>>({});
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [workDays, setWorkDays] = useState<number[]>([]);
  const [shiftStartHour, setShiftStartHour] = useState(8);
  const [shiftEndHour, setShiftEndHour] = useState(18);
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
    setSkillLevels({});
    setScheduleEnabled(false);
    setWorkDays([]);
    setShiftStartHour(8);
    setShiftEndHour(18);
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
    setSkillLevels({ ...(emp.skillLevels ?? {}) });
    setScheduleEnabled(!!emp.schedule);
    setWorkDays(emp.schedule?.workDays ?? []);
    setShiftStartHour(emp.schedule?.startHour ?? 8);
    setShiftEndHour(emp.schedule?.endHour ?? 18);
    setCreating(true);
  };

  const toggleSkill = (sid: string) => {
    setSkillIds((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid],
    );
  };

  const handleSkillLevel = (sid: string, level: number) => {
    setSkillLevels((prev) => ({ ...prev, [sid]: level }));
  };

  const toggleWorkDay = (day: number) => {
    setWorkDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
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
        skillLevels,
        schedule: scheduleEnabled
          ? { workDays, startHour: shiftStartHour, endHour: shiftEndHour }
          : undefined,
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
      <TeamHeader
        availableCount={employees.filter((e) => e.status === 'AVAILABLE').length}
        busyCount={employees.filter((e) => e.status === 'BUSY').length}
        activeCount={employees.filter((e) => e.isActive).length}
        maxEmployees={limits.maxEmployees}
        showAddButton={section === 'washers'}
        onCreate={openCreate}
        section={section}
        isOwnerSession={isOwnerSession}
        onSelectSection={setSection}
      />

      {section === 'managers' && isOwnerSession ? (
        <ManagersPinTab onToast={onToast} />
      ) : section === 'access' && isOwnerSession ? (
        <TeamAccessTab onToast={onToast} />
      ) : (
        <>
          <WashersGrid
            employees={employees}
            services={services}
            onEdit={openEdit}
            onStatus={(emp, status) => void handleStatus(emp, status)}
          />

          <EmployeeEditorModal
            open={creating}
            editing={editing}
            services={services}
            firstName={firstName}
            onFirstNameChange={setFirstName}
            lastName={lastName}
            onLastNameChange={setLastName}
            phone={phone}
            onPhoneChange={setPhone}
            photoUrl={photoUrl}
            onPhotoUrlChange={setPhotoUrl}
            maxConcurrent={maxConcurrent}
            onMaxConcurrentChange={setMaxConcurrent}
            skillIds={skillIds}
            onToggleSkill={toggleSkill}
            skillLevels={skillLevels}
            onSkillLevelChange={handleSkillLevel}
            scheduleEnabled={scheduleEnabled}
            onScheduleEnabledChange={setScheduleEnabled}
            workDays={workDays}
            onToggleWorkDay={toggleWorkDay}
            shiftStartHour={shiftStartHour}
            onShiftStartHourChange={setShiftStartHour}
            shiftEndHour={shiftEndHour}
            onShiftEndHourChange={setShiftEndHour}
            saving={saving}
            onClose={() => setCreating(false)}
            onSubmit={(e) => void handleSave(e)}
          />
        </>
      )}
    </div>
  );
}
