/** Données des forfaits SaaS (Phase 8 : séparées des helpers de `saasPlans.ts`). */
import type { PlanId, SubscriptionStatus } from '../types/domain';

export interface SaaSPlanConfig {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceXof: number;
  yearlyMonthlyPriceXof: number;
  yearlyTotalXof: number;
  maxStations: number;
  maxBays: number;
  maxEmployees: number;
  maxMembers: number;
  maxOrdersPerMonth: number;
  highlighted?: boolean;
  features: string[];
}

export const SAAS_PLANS: Record<PlanId, SaaSPlanConfig> = {
  FREE_TRIAL: {
    id: 'FREE_TRIAL',
    name: 'Essai gratuit',
    tagline: '14 jours complets pour démarrer sans engagement.',
    monthlyPriceXof: 0,
    yearlyMonthlyPriceXof: 0,
    yearlyTotalXof: 0,
    maxStations: 1,
    maxBays: 6,
    maxEmployees: 8,
    maxMembers: 3,
    maxOrdersPerMonth: 250,
    features: [
      '1 station active',
      'Jusqu’à 6 baies et 8 laveurs',
      '3 comptes collaborateurs',
      '250 tickets de lavage / mois',
      'PWA mobile-first & mode hors ligne',
    ],
  },
  STARTER: {
    id: 'STARTER',
    name: 'Starter',
    tagline: 'Idéal pour une station de quartier indépendante.',
    monthlyPriceXof: 15000,
    yearlyMonthlyPriceXof: 12000,
    yearlyTotalXof: 144000,
    maxStations: 1,
    maxBays: 6,
    maxEmployees: 10,
    maxMembers: 4,
    maxOrdersPerMonth: 800,
    features: [
      '1 station active',
      'Jusqu’à 6 baies et 10 laveurs',
      '4 comptes collaborateurs (RBAC)',
      '800 tickets / mois',
      'Caisse FCFA, reçus & exports CSV',
    ],
  },
  PRO: {
    id: 'PRO',
    name: 'Pro',
    tagline: 'Pour les stations à fort trafic et petits réseaux.',
    monthlyPriceXof: 35000,
    yearlyMonthlyPriceXof: 28000,
    yearlyTotalXof: 336000,
    maxStations: 3,
    maxBays: 15,
    maxEmployees: 25,
    maxMembers: 12,
    maxOrdersPerMonth: 5000,
    highlighted: true,
    features: [
      'Jusqu’à 3 stations multi-sites',
      '15 baies & 25 laveurs par station',
      '12 comptes collaborateurs (RBAC)',
      '5 000 tickets / mois par station',
      'Journal d’audit & dispatch avancé',
    ],
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Entreprise',
    tagline: 'Réseaux multi-communes, flottes et stations premium.',
    monthlyPriceXof: 75000,
    yearlyMonthlyPriceXof: 60000,
    yearlyTotalXof: 720000,
    maxStations: 10,
    maxBays: 30,
    maxEmployees: 40,
    maxMembers: 30,
    maxOrdersPerMonth: 25000,
    features: [
      'Jusqu’à 10 stations centralisées',
      '30 baies & 40 laveurs par station',
      '30 comptes collaborateurs',
      '25 000 tickets / mois par station',
      'Accompagnement dédié & SLA prioritaire',
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ['STARTER', 'PRO', 'ENTERPRISE'];

export const SUBSCRIPTION_STATUS_META: Record<
  SubscriptionStatus,
  { label: string; colorClass: string }
> = {
  TRIALING: { label: 'Période d’essai', colorClass: 'text-sky-600 dark:text-sky-400' },
  ACTIVE: { label: 'Actif', colorClass: 'text-emerald-600 dark:text-emerald-400' },
  PAST_DUE: { label: 'Paiement attendu', colorClass: 'text-amber-600 dark:text-amber-400' },
  SUSPENDED: { label: 'Suspendu', colorClass: 'text-rose-600 dark:text-rose-400' },
};

export const PLATFORM_ADMIN_EMAIL = 'obicolorado1@gmail.com';
