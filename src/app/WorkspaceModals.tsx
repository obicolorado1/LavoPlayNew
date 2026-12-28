import { Suspense } from 'react';
import type { WashOrder } from '../types/domain';
import {
  AllocationModal,
  ManagerPinModal,
  NewWashWizard,
  StationOnboarding,
  WashOrderDetailModal,
} from './lazyViews';

interface WorkspaceModalsProps {
  stationModalOpen: boolean;
  onCloseStationModal: () => void;
  pinModalOpen: boolean;
  onClosePinModal: () => void;
  onManagerUnlocked: (name: string) => void;
  newWashOpen: boolean;
  onCloseNewWash: () => void;
  detailOrderId: string | null;
  onCloseDetail: () => void;
  onOpenAssign: (id: string) => void;
  assigningOrder: WashOrder | null;
  onCloseAssign: () => void;
  onToast: (msg: string) => void;
}

/** Modales transverses de l'espace station, montées à la demande seulement. */
export function WorkspaceModals({
  stationModalOpen,
  onCloseStationModal,
  pinModalOpen,
  onClosePinModal,
  onManagerUnlocked,
  newWashOpen,
  onCloseNewWash,
  detailOrderId,
  onCloseDetail,
  onOpenAssign,
  assigningOrder,
  onCloseAssign,
  onToast,
}: WorkspaceModalsProps) {
  return (
    <>
      {stationModalOpen && (
        <Suspense fallback={null}>
          <StationOnboarding onClose={onCloseStationModal} />
        </Suspense>
      )}

      {pinModalOpen && (
        <Suspense fallback={null}>
          <ManagerPinModal
            open={pinModalOpen}
            onClose={onClosePinModal}
            onUnlocked={onManagerUnlocked}
          />
        </Suspense>
      )}

      {newWashOpen && (
        <Suspense fallback={null}>
          <NewWashWizard
            open={newWashOpen}
            onClose={onCloseNewWash}
            onCreated={onToast}
          />
        </Suspense>
      )}

      {detailOrderId && (
        <Suspense fallback={null}>
          <WashOrderDetailModal
            orderId={detailOrderId}
            onClose={onCloseDetail}
            onOpenAssign={onOpenAssign}
            onToast={onToast}
          />
        </Suspense>
      )}

      {assigningOrder && (
        <Suspense fallback={null}>
          <AllocationModal
            order={assigningOrder}
            onClose={onCloseAssign}
            onAssigned={onToast}
          />
        </Suspense>
      )}

    </>
  );
}
