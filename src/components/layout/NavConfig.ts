import {
  Banknote,
  Contact,
  CreditCard,
  GitBranch,
  LayoutDashboard,
  ListOrdered,
  MessageSquare,
  Settings,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import type { ManagerPermissionKey, UserRole } from '../../types/domain';

export type NavTabId =
  | 'dashboard'
  | 'queue'
  | 'dispatch'
  | 'bays'
  | 'customers'
  | 'team'
  | 'cash'
  | 'messages'
  | 'billing'
  | 'settings';

export interface NavItem {
  id: NavTabId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  mobilePrimary?: boolean;
  allowedRoles: UserRole[];
  requiredPermission?: ManagerPermissionKey;
  ownerOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Tableau de bord',
    shortLabel: 'Accueil',
    icon: LayoutDashboard,
    mobilePrimary: true,
    allowedRoles: ['OWNER', 'MANAGER', 'RECEPTIONIST', 'WASHER'],
    requiredPermission: 'canViewReports',
  },
  {
    id: 'queue',
    label: 'File d’attente',
    shortLabel: 'File',
    icon: ListOrdered,
    mobilePrimary: true,
    allowedRoles: ['OWNER', 'MANAGER', 'RECEPTIONIST', 'WASHER'],
    requiredPermission: 'canManageQueue',
  },
  {
    id: 'dispatch',
    label: 'Dispatch',
    shortLabel: 'Dispatch',
    icon: GitBranch,
    mobilePrimary: true,
    allowedRoles: ['OWNER', 'MANAGER'],
    requiredPermission: 'canDispatch',
  },
  {
    id: 'bays',
    label: 'Plan des baies',
    shortLabel: 'Baies',
    icon: Warehouse,
    mobilePrimary: true,
    allowedRoles: ['OWNER', 'MANAGER', 'RECEPTIONIST', 'WASHER'],
    requiredPermission: 'canManageBays',
  },
  {
    id: 'customers',
    label: 'Clients',
    shortLabel: 'Clients',
    icon: Contact,
    allowedRoles: ['OWNER', 'MANAGER', 'RECEPTIONIST'],
    requiredPermission: 'canManageCustomers',
  },
  {
    id: 'team',
    label: 'Équipe & Accès',
    shortLabel: 'Équipe',
    icon: Users,
    allowedRoles: ['OWNER', 'MANAGER'],
    requiredPermission: 'canManageWashers',
  },
  {
    id: 'cash',
    label: 'Caisse',
    shortLabel: 'Caisse',
    icon: Banknote,
    mobilePrimary: true,
    allowedRoles: ['OWNER', 'MANAGER', 'RECEPTIONIST'],
    requiredPermission: 'canHandleCash',
  },
  {
    id: 'messages',
    label: 'Messages & Support',
    shortLabel: 'Chat',
    icon: MessageSquare,
    allowedRoles: ['OWNER', 'MANAGER'],
  },
  {
    id: 'billing',
    label: 'Abonnement',
    shortLabel: 'Forfait',
    icon: CreditCard,
    allowedRoles: ['OWNER'],
    ownerOnly: true,
  },
  {
    id: 'settings',
    label: 'Paramètres',
    shortLabel: 'Réglages',
    icon: Settings,
    allowedRoles: ['OWNER', 'MANAGER'],
    requiredPermission: 'canEditCatalog',
  },
];
