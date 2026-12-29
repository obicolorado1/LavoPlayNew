import { describe, expect, it } from 'vitest';
import type { ManagerPermissionKey, ManagerPermissions } from '../types/domain';
import { ALL_PERMISSIONS_TRUE, MANAGER_PERMISSION_LIST, MANAGER_PRESETS } from './managerPermissions';

const EXPECTED_KEYS: ManagerPermissionKey[] = [
  'canCreateOrder',
  'canManageQueue',
  'canDispatch',
  'canManageBays',
  'canManageCustomers',
  'canManageWashers',
  'canHandleCash',
  'canViewReports',
  'canEditCatalog',
  'canContactSupport',
];

describe('matrice de permissions manager (PIN overlay)', () => {
  it('la liste expose exactement les 10 clés, sans doublon', () => {
    const keys = MANAGER_PERMISSION_LIST.map((p) => p.key);
    expect([...new Set(keys)]).toHaveLength(10);
    expect(new Set(keys)).toEqual(new Set(EXPECTED_KEYS));
    for (const meta of MANAGER_PERMISSION_LIST) {
      expect(meta.label.trim().length).toBeGreaterThan(0);
      expect(meta.description.trim().length).toBeGreaterThan(0);
    }
  });

  it('chaque preset définit les 10 clés en booléen', () => {
    for (const preset of Object.values(MANAGER_PRESETS)) {
      expect(new Set(Object.keys(preset.permissions))).toEqual(new Set(EXPECTED_KEYS));
      for (const value of Object.values(preset.permissions)) {
        expect(typeof value).toBe('boolean');
      }
    }
  });

  it('les presets ont exactement la sémantique documentée', () => {
    const granted = (perm: ManagerPermissions): string[] =>
      EXPECTED_KEYS.filter((k) => perm[k]).sort();

    expect(granted(MANAGER_PRESETS.FULL.permissions)).toEqual([...EXPECTED_KEYS].sort());
    expect(granted(MANAGER_PRESETS.SHIFT_LEAD.permissions)).toEqual(
      [
        'canCreateOrder',
        'canManageQueue',
        'canDispatch',
        'canManageBays',
        'canManageCustomers',
        'canManageWashers',
        'canViewReports',
      ].sort(),
    );
    expect(granted(MANAGER_PRESETS.CASHIER.permissions)).toEqual(
      ['canCreateOrder', 'canManageCustomers', 'canHandleCash', 'canViewReports'].sort(),
    );
  });

  it('ALL_PERMISSIONS_TRUE vaut le preset FULL', () => {
    expect(ALL_PERMISSIONS_TRUE).toBe(MANAGER_PRESETS.FULL.permissions);
    expect(Object.values(ALL_PERMISSIONS_TRUE).every(Boolean)).toBe(true);
  });
});
