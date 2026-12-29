import { formatXof } from '../../lib/format';

/** Formate l'écart de caisse avec son qualificatif (équilibrée / excédent / manquant). */
export function formatVariance(varianceXof: number): string {
  if (varianceXof === 0) return '0 FCFA (équilibrée)';
  if (varianceXof > 0) return `+${formatXof(varianceXof)} (excédent)`;
  return `-${formatXof(Math.abs(varianceXof))} (manquant)`;
}
