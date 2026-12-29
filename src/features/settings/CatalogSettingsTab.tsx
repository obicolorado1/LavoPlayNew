import { useState } from 'react';
import type { ServiceItem, ServicePackage } from '../../types/domain';
import { PackageEditorModal } from './PackageEditorModal';
import { PackagesSection } from './PackagesSection';
import { ServiceCategoriesSection } from './ServiceCategoriesSection';
import { ServiceEditorModal } from './ServiceEditorModal';
import { ServicesListSection } from './ServicesListSection';
import { VehicleCategoriesSection } from './VehicleCategoriesSection';

/**
 * Onglet Catalogue des paramètres : catégories (véhicules/prestations),
 * prestations tarifées et forfaits. Chaque section est un composant
 * dédié du même dossier (Phase 8) ; cet onglet orchestre les modales.
 */
export function CatalogSettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<ServicePackage | null>(null);

  const openPkgModal = (pkg?: ServicePackage) => {
    setEditingPkg(pkg ?? null);
    setPkgModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-2 gap-5">
        <VehicleCategoriesSection onToast={onToast} />
        <ServiceCategoriesSection onToast={onToast} />
      </div>

      <ServicesListSection
        onCreate={() => {
          setEditingService(null);
          setServiceModalOpen(true);
        }}
        onEdit={(service) => {
          setEditingService(service);
          setServiceModalOpen(true);
        }}
      />

      <PackagesSection onCreate={() => openPkgModal()} onEdit={(pkg) => openPkgModal(pkg)} />

      <ServiceEditorModal
        open={serviceModalOpen}
        editing={editingService}
        onClose={() => setServiceModalOpen(false)}
        onSaved={onToast}
      />

      <PackageEditorModal
        open={pkgModalOpen}
        editing={editingPkg}
        onClose={() => setPkgModalOpen(false)}
        onToast={onToast}
      />
    </div>
  );
}
