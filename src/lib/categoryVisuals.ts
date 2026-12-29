/**
 * Assainissement des visuels de catégories de véhicules (§4.2), fonction
 * pure testable : l'icône est tronquée par points de code (une paire
 * surrogate ou une séquence ZWJ ne doit jamais être coupée en plein
 * caractère) et l'image n'accepte que http(s) ou chemin local — jamais
 * de `data:` en base, même garde que `logoUrl` de la station.
 */
import { clampStr } from './format';

/** Icône de catégorie : glyphe court, 16 points de code maximum. */
export function sanitizeCategoryIcon(value: string): string {
  return [...value.trim()].slice(0, 16).join('');
}

/** Image de catégorie : URL http(s) ou chemin local uniquement, 500 caractères max. */
export function sanitizeCategoryImageUrl(value: string): string {
  const v = clampStr(value, 500);
  return v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/') ? v : '';
}
