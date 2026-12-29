/** Catégories de véhicules du preset initial (Côte d’Ivoire). */
export const PRESET_VEHICLE_CATEGORIES = [
  { id: 'vc-moto', name: 'Moto', icon: '🏍️', sizeClass: 'XS', sortOrder: 1 },
  { id: 'vc-berline', name: 'Berline', icon: '🚗', sizeClass: 'M', sortOrder: 2 },
  { id: 'vc-suv', name: 'SUV / 4x4', icon: '🚙', sizeClass: 'L', sortOrder: 3 },
  { id: 'vc-pickup', name: 'Pick-up', icon: '🛻', sizeClass: 'XL', sortOrder: 4 },
  { id: 'vc-minibus', name: 'Minibus / Utilitaire', icon: '🚐', sizeClass: 'XL', sortOrder: 5 },
];

/** Catégories de prestations du preset initial. */
export const PRESET_SERVICE_CATEGORIES = [
  { id: 'sc-ext', name: 'Lavage extérieur', color: '#38BDF8', sortOrder: 1 },
  { id: 'sc-int', name: 'Lavage intérieur', color: '#34D399', sortOrder: 2 },
  { id: 'sc-comp', name: 'Lavage complet', color: '#818CF8', sortOrder: 3 },
  { id: 'sc-detail', name: 'Detailing & Soin', color: '#F59E0B', sortOrder: 4 },
];

/** Prestations tarifées par catégorie du preset initial. */
export const PRESET_SERVICES = [
  {
    id: 'srv-ext-simple',
    categoryId: 'sc-ext',
    name: 'Lavage extérieur express',
    requiredEquipmentIds: ['high_pressure'],
    description: 'Prélavage mousse, haute pression, jantes et séchage microfibre.',
    estimatedDurationMinutes: 20,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    basePriceXof: 2000,
    pricesByCategory: {
      'vc-moto': 1000,
      'vc-berline': 2000,
      'vc-suv': 2500,
      'vc-pickup': 3000,
      'vc-minibus': 4000,
    },
    options: [
      { id: 'opt-cire', name: 'Finition cire brillante', additionalPriceXof: 1000, additionalDurationMinutes: 10 },
    ],
  },
  {
    id: 'srv-int-aspi',
    categoryId: 'sc-int',
    name: 'Nettoyage intérieur & tapis',
    requiredEquipmentIds: ['vacuum'],
    description: 'Aspiration complète, dépoussiérage tableau de bord, vitres et tapis.',
    estimatedDurationMinutes: 25,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    basePriceXof: 2500,
    pricesByCategory: {
      'vc-berline': 2500,
      'vc-suv': 3000,
      'vc-pickup': 3500,
      'vc-minibus': 4500,
    },
    options: [
      { id: 'opt-deso', name: 'Désodorisation habitacle', additionalPriceXof: 1000, additionalDurationMinutes: 5 },
    ],
  },
  {
    id: 'srv-complet',
    categoryId: 'sc-comp',
    name: 'Lavage complet',
    requiredEquipmentIds: ['high_pressure', 'vacuum'],
    description: 'Extérieur haute pression + intérieur complet + brillance pneus.',
    estimatedDurationMinutes: 40,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    basePriceXof: 4000,
    pricesByCategory: {
      'vc-berline': 4000,
      'vc-suv': 5000,
      'vc-pickup': 6000,
      'vc-minibus': 7500,
    },
    options: [
      { id: 'opt-moteur', name: 'Lavage moteur', additionalPriceXof: 2500, additionalDurationMinutes: 15 },
      { id: 'opt-deso2', name: 'Désodorisation', additionalPriceXof: 1000, additionalDurationMinutes: 5 },
    ],
  },
  {
    id: 'srv-sieges',
    categoryId: 'sc-detail',
    name: 'Shampoing sièges & moquettes',
    requiredEquipmentIds: ['extractor'],
    requiredSkillLevel: 2,
    description: 'Injection-extraction en profondeur des sièges tissu ou soin cuir.',
    estimatedDurationMinutes: 60,
    requiredTeamSizeMin: 2,
    requiredTeamSizeMax: 3,
    basePriceXof: 12000,
    pricesByCategory: {
      'vc-berline': 12000,
      'vc-suv': 15000,
      'vc-pickup': 16000,
      'vc-minibus': 20000,
    },
    options: [],
  },
  {
    id: 'srv-moteur',
    categoryId: 'sc-detail',
    name: 'Dégraissage moteur',
    requiredEquipmentIds: ['high_pressure'],
    description: 'Protection des connectiques, dégraissage vapeur et dressing plastiques.',
    estimatedDurationMinutes: 30,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 1,
    basePriceXof: 4000,
    pricesByCategory: {
      'vc-berline': 4000,
      'vc-suv': 5000,
      'vc-pickup': 5500,
    },
    options: [],
  },
];
/** Forfait du preset initial. */
export const PRESET_PACKAGE = {
  id: 'pkg-confort',
  name: 'Pack Confort Abidjan',
  description: 'Lavage complet + dégraissage moteur à tarif préférentiel.',
  priceXof: 7000,
  serviceIds: ['srv-complet', 'srv-moteur'],
};

/** Baies du preset initial (compatibilités et équipements). */
export const PRESET_BAYS = [
  {
    id: 'bay-01',
    name: 'Baie 01 — Express',
    code: 'B01',
    vehicleSizeLimit: 'L',
    compatibleServiceCategoryIds: ['sc-ext', 'sc-comp'],
    equipmentLabel: 'Kärcher HP · Canon à mousse',
    equipmentIds: ['high_pressure', 'foam_cannon'],
  },
  {
    id: 'bay-02',
    name: 'Baie 02 — Complet',
    code: 'B02',
    vehicleSizeLimit: 'XL',
    compatibleServiceCategoryIds: ['sc-ext', 'sc-int', 'sc-comp'],
    equipmentLabel: 'HP · Aspirateur industriel · Soufflette',
    equipmentIds: ['high_pressure', 'vacuum', 'air_blow'],
  },
  {
    id: 'bay-03',
    name: 'Baie 03 — Intérieur',
    code: 'B03',
    vehicleSizeLimit: 'L',
    compatibleServiceCategoryIds: ['sc-int', 'sc-comp'],
    equipmentLabel: 'Double aspirateur · Vapeur sèche',
    equipmentIds: ['vacuum', 'steam'],
  },
  {
    id: 'bay-04',
    name: 'Baie 04 — Detailing',
    code: 'B04',
    vehicleSizeLimit: 'XL',
    compatibleServiceCategoryIds: ['sc-ext', 'sc-int', 'sc-comp', 'sc-detail'],
    equipmentLabel: 'Injecteur-extracteur · Lustreuse · LED',
    equipmentIds: ['extractor', 'polisher'],
  },
];

/** Laveurs du preset initial (compétences par prestation). */
export const PRESET_EMPLOYEES = [
  {
    id: 'emp-koffi',
    firstName: 'Koffi',
    lastName: 'Konan',
    phone: '+225 07 01 22 34 56',
    skillServiceIds: ['srv-ext-simple', 'srv-complet', 'srv-moteur'],
    skillLevels: { 'srv-complet': 2, 'srv-moteur': 2 },
  },
  {
    id: 'emp-ibrahim',
    firstName: 'Ibrahim',
    lastName: 'Traoré',
    phone: '+225 05 44 12 89 10',
    skillServiceIds: ['srv-int-aspi', 'srv-complet', 'srv-sieges'],
    skillLevels: { 'srv-sieges': 2 },
    schedule: { workDays: [1, 2, 3, 4, 5], startHour: 8, endHour: 17 },
  },
  {
    id: 'emp-yao',
    firstName: 'Yao',
    lastName: 'Kouamé',
    phone: '+225 01 53 77 18 02',
    skillServiceIds: ['srv-ext-simple', 'srv-int-aspi', 'srv-complet'],
  },
  {
    id: 'emp-sekou',
    firstName: 'Sékou',
    lastName: 'Diabaté',
    phone: '+225 07 89 65 43 21',
    skillServiceIds: ['srv-sieges', 'srv-moteur', 'srv-complet', 'srv-int-aspi'],
    skillLevels: { 'srv-sieges': 3, 'srv-moteur': 2 },
    schedule: { workDays: [1, 2, 3, 4, 5, 6], startHour: 9, endHour: 18 },
  },
  {
    id: 'emp-aya',
    firstName: 'Aya',
    lastName: 'Bamba',
    phone: '+225 05 66 23 19 44',
    skillServiceIds: ['srv-ext-simple', 'srv-int-aspi', 'srv-complet'],
  },
];
