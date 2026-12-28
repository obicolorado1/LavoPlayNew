import type { ManagerPermissionKey, ManagerPermissions } from '../types/domain';

export interface PermissionMeta {
  key: ManagerPermissionKey;
  label: string;
  description: string;
}

export const MANAGER_PERMISSION_LIST: PermissionMeta[] = [
  { key: 'canCreateOrder', label: 'Créer des lavages', description: 'Enregistrer de nouveaux véhicules et tickets.' },
  { key: 'canManageQueue', label: 'Gérer la file d’attente', description: 'Priorités et réordonnancement FIFO.' },
  { key: 'canDispatch', label: 'Dispatch & affectations', description: 'Affecter ou réaffecter baies et laveurs.' },
  { key: 'canManageBays', label: 'Piloter les baies', description: 'Ouvrir, nettoyer ou mettre en maintenance.' },
  { key: 'canManageCustomers', label: 'Répertoire clients', description: 'Consulter, ajouter ou modifier des clients.' },
  { key: 'canManageWashers', label: 'Présences laveurs', description: 'Gérer les statuts disponible / pause / absent.' },
  { key: 'canHandleCash', label: 'Caisse & encaissements', description: 'Encaisser, ouvrir ou clôturer la caisse.' },
  { key: 'canViewReports', label: 'Tableau de bord & KPI', description: 'Voir les indicateurs et recettes du jour.' },
  { key: 'canEditCatalog', label: 'Tarifs & catalogue', description: 'Modifier prestations, prix FCFA et forfaits.' },
  { key: 'canContactSupport', label: 'Support webmaster', description: 'Contacter le support plateforme LavoFlow.' },
];

export const MANAGER_PRESETS: Record<
  'FULL' | 'SHIFT_LEAD' | 'CASHIER',
  { label: string; jobTitle: string; permissions: ManagerPermissions }
> = {
  FULL: {
    label: 'Gérant complet',
    jobTitle: 'Gérant de station',
    permissions: {
      canCreateOrder: true,
      canManageQueue: true,
      canDispatch: true,
      canManageBays: true,
      canManageCustomers: true,
      canManageWashers: true,
      canHandleCash: true,
      canViewReports: true,
      canEditCatalog: true,
      canContactSupport: true,
    },
  },
  SHIFT_LEAD: {
    label: 'Chef de piste',
    jobTitle: 'Chef de piste',
    permissions: {
      canCreateOrder: true,
      canManageQueue: true,
      canDispatch: true,
      canManageBays: true,
      canManageCustomers: true,
      canManageWashers: true,
      canHandleCash: false,
      canViewReports: true,
      canEditCatalog: false,
      canContactSupport: false,
    },
  },
  CASHIER: {
    label: 'Chef de caisse',
    jobTitle: 'Responsable caisse',
    permissions: {
      canCreateOrder: true,
      canManageQueue: false,
      canDispatch: false,
      canManageBays: false,
      canManageCustomers: true,
      canManageWashers: false,
      canHandleCash: true,
      canViewReports: true,
      canEditCatalog: false,
      canContactSupport: false,
    },
  },
};

export const ALL_PERMISSIONS_TRUE: ManagerPermissions = MANAGER_PRESETS.FULL.permissions;
