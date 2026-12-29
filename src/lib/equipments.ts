/**
 * Catalogue fixe des équipements de baie (§19, équipements structurés).
 * Les identifiants sont stockés tels quels sur les baies
 * (`Bay.equipmentIds`) et sur les prestations (`requiredEquipmentIds`,
 * figés dans le snapshot de la commande) ; les règles valident la
 * forme (liste de chaînes courtes), l'app garantit l'appartenance
 * au catalogue — même séparation que pour les catégories compatibles.
 */
export interface EquipmentCatalogItem {
  id: string;
  label: string;
}

export const EQUIPMENT_CATALOG: EquipmentCatalogItem[] = [
  { id: 'high_pressure', label: 'Haute pression' },
  { id: 'foam_cannon', label: 'Canon à mousse' },
  { id: 'vacuum', label: 'Aspirateur' },
  { id: 'steam', label: 'Vapeur sèche' },
  { id: 'extractor', label: 'Injecteur-extracteur' },
  { id: 'polisher', label: 'Lustreuse / polisseuse' },
  { id: 'air_blow', label: 'Soufflette / séchage à air' },
  { id: 'lift', label: 'Pont élévateur' },
];

/** Libellé lisible d'un identifiant d'équipement (repli : l'identifiant). */
export function equipmentLabel(id: string): string {
  return EQUIPMENT_CATALOG.find((e) => e.id === id)?.label ?? id;
}
