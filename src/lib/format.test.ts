import { describe, expect, it } from 'vitest';
import {
  clampInt,
  elapsedMinutes,
  formatDuration,
  formatElapsedSince,
  formatReceiptNumber,
  formatShortXof,
  formatTicketNumber,
  formatXof,
  getDayKey,
  getEmployeeCompletedToday,
} from './format';

const normalized = (s: string): string => s.replace(/[\s\u202F\u00A0]/g, '');

describe('formatXof', () => {
  it('formate les montants entiers avec suffixe FCFA', () => {
    expect(formatXof(0)).toBe('0 FCFA');
    expect(formatXof(999)).toBe('999 FCFA');
    expect(normalized(formatXof(2500))).toBe('2500FCFA');
    expect(normalized(formatXof(1_000_000))).toBe('1000000FCFA');
  });

  it('arrondit et retombe à 0 sur valeur non finie', () => {
    expect(normalized(formatXof(2500.6))).toBe('2501FCFA');
    expect(formatXof(Number.NaN)).toBe('0 FCFA');
    expect(formatXof(Number.POSITIVE_INFINITY)).toBe('0 FCFA');
  });
});

describe('formatShortXof', () => {
  it('utilise les paliers F, k F et M F', () => {
    expect(formatShortXof(999)).toBe('999 F');
    expect(formatShortXof(1000)).toBe('1k F');
    expect(formatShortXof(2500)).toBe('3k F');
    expect(formatShortXof(1_000_000)).toBe('1,0M F');
    expect(formatShortXof(2_500_000)).toBe('2,5M F');
    expect(formatShortXof(Number.NaN)).toBe('0 F');
  });
});

describe('formatDuration / durées écoulées', () => {
  it('formate minutes puis heures', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(90)).toBe('1h30');
    expect(formatDuration(125)).toBe('2h05');
    expect(formatDuration(-30)).toBe('0 min');
    expect(formatDuration(59.6)).toBe('1h');
  });

  it('elapsedMinutes / formatElapsedSince gèrent absence et futur', () => {
    const now = 1_800_000_000_000;
    expect(elapsedMinutes(undefined, now)).toBe(0);
    expect(elapsedMinutes(0, now)).toBe(0);
    expect(formatElapsedSince(undefined, now)).toBe('—');
    expect(formatElapsedSince(0, now)).toBe('—');
    expect(elapsedMinutes(now - 90 * 60_000, now)).toBe(90);
    expect(formatElapsedSince(now - 90 * 60_000, now)).toBe('1h30');
    expect(elapsedMinutes(now + 60_000, now)).toBe(0);
    expect(formatElapsedSince(now + 60_000, now)).toBe('0 min');
  });
});

describe('numérotation tickets et reçus', () => {
  it('padde la séquence à 4 chiffres avec l’année fournie', () => {
    expect(formatTicketNumber(7, 2026)).toBe('LAV-2026-0007');
    expect(formatReceiptNumber(42, 2026)).toBe('REC-2026-0042');
    expect(formatTicketNumber(10000, 2026)).toBe('LAV-2026-10000');
  });
});

describe('clampInt', () => {
  it('borne, arrondit et retombe au minimum sur entrée invalide', () => {
    expect(clampInt(undefined, 1, 5)).toBe(1);
    expect(clampInt(Number.NaN, 1, 5)).toBe(1);
    expect(clampInt(0, 1, 5)).toBe(1);
    expect(clampInt(99, 1, 5)).toBe(5);
    expect(clampInt(2.4, 1, 5)).toBe(2);
    expect(clampInt(2.5, 1, 5)).toBe(3);
  });
});

describe('clés de jour et compteur quotidien laveur', () => {
  it('getDayKey rend la date locale YYYY-MM-DD', () => {
    expect(getDayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(getDayKey(new Date(2026, 11, 31, 0, 1).getTime())).toBe('2026-12-31');
  });

  it('le compteur du jour retombe à 0 dès que la clé change', () => {
    const today = '2026-12-28';
    expect(getEmployeeCompletedToday({ completedTodayCount: 7, lastCompletedDayKey: today }, today)).toBe(7);
    expect(getEmployeeCompletedToday({ completedTodayCount: 7, lastCompletedDayKey: '2026-12-27' }, today)).toBe(0);
    expect(getEmployeeCompletedToday({ completedTodayCount: 7 }, today)).toBe(0);
    expect(getEmployeeCompletedToday({ completedTodayCount: -3, lastCompletedDayKey: today }, today)).toBe(0);
    expect(getEmployeeCompletedToday({ lastCompletedDayKey: today }, today)).toBe(0);
  });
});
