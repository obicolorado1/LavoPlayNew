import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { updateStationManager } from '../../services/managerRepository';
import type { StationManager } from '../../types/domain';
import { ManagerEditorModal } from './ManagerEditorModal';
import { ManagersListSection } from './ManagersListSection';

/**
 * Onglet « Gérants PIN » des paramètres : liste des gérants et édition
 * de leurs permissions. L'éditeur et la liste vivent dans des composants
 * dédiés du même dossier (Phase 8).
 */
export function ManagersPinTab({ onToast }: { onToast: (msg: string) => void }) {
  const { user, activeStationId, actorDisplayName } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StationManager | null>(null);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (mgr: StationManager) => {
    setEditing(mgr);
    setModalOpen(true);
  };

  const quickToggleActive = async (mgr: StationManager) => {
    if (!activeStationId || !user) return;
    await updateStationManager({
      stationId: activeStationId,
      managerId: mgr.id,
      displayName: mgr.displayName,
      phone: mgr.phone,
      jobTitle: mgr.jobTitle,
      permissions: mgr.permissions,
      isActive: !mgr.isActive,
      actorId: user.uid,
      actorName: actorDisplayName,
    });
    onToast(
      mgr.isActive
        ? `Accès PIN suspendu pour ${mgr.displayName}.`
        : `Accès PIN réactivé pour ${mgr.displayName}.`,
    );
  };

  return (
    <div className="space-y-4">
      <ManagersListSection
        onCreate={openCreate}
        onEdit={openEdit}
        onToggleActive={(mgr) => void quickToggleActive(mgr)}
      />

      <ManagerEditorModal
        open={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
        onToast={onToast}
      />
    </div>
  );
}
