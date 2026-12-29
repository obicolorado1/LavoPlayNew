# PHASE 0 — RAPPORT D'AUDIT INTÉGRAL DU PROJET

> **Application :** LavoFlow — gestion intelligente de station de lavage automobile (Côte d'Ivoire, XOF)
> **Date :** 2026-12-28 · **Branche :** `arena/7bfc9e4d-lavoplaynew` (depuis `ec0b46d` de `main`)
> **Cahier des charges :** `Roadmap.md` (§1 à §22) · **Méthode :** §2.1 et §19 du prompt
> **Périmètre examiné :** 62 fichiers TypeScript/TSX (15 442 lignes), `firestore.rules`
> (1 139 lignes), `firebase-blueprint.json`, `security_spec.md`, `vite.config.ts`,
> `package.json`, écrans `src/features/*`, services `src/services/*`.
> **Aucune modification de code métier n'a été faite pendant cette phase** (audit seul,
> conformément à « COMMENCE PAR LA PHASE 0 »), hors création de ce rapport, de
> `Roadmap.md` et de `README.md`, pose du harnais de tests Vitest du moteur
> pur (fin de phase, §7) et `server.allowedHosts` dev dans `vite.config.ts`
> pour l'aperçu. Base de référence vérifiée : `tsc --noEmit` ✅,
> `vite build` ✅ (détails §7).

Légende des statuts module : ✅ présent dans le code · 🔶 partiel / simplifié ·
⬜ absent · ⚠️ présent mais durcissement requis. **« Présent » ne signifie pas
« testé en conditions réelles multi-utilisateurs »** : le projet ne contenait
aucun test automatisé au moment de l'audit.

---

## 1. Synthèse exécutive

1. **Ce n'est pas un squelette.** Le dépôt contient déjà une application
   fonctionnelle complète sur le plan code : réception (wizard en 3 étapes),
   file d'attente FIFO + priorités avec **position recalculée**, moteur
   d'analyse d'affectation déterministe (compatibilités baie + compétences),
   **Centre de dispatch**, plan des baies, workflow avec machine à états,
   contrôle qualité, caisse transactionnelle, catalogue personnalisable
   (tarifs par catégorie de véhicule, options, forfaits), PWA installable et
   brouillons hors ligne. Réécrire serait une perte et une violation de §2.1.
2. **Le backend de la stack de référence (§2.2) n'existe pas.** Pas de
   `server/`, pas de Neon/PostgreSQL, pas d'ORM, pas d'API REST : tout repose
   sur **Firebase (Auth Google + Firestore)** appelé directement depuis le
   frontend, avec `firestore.rules` comme frontière de sécurité. Le modèle
   Postgres du §10 est cartographié au §5 pour permettre une migration future,
   mais **aucune migration ne doit démarrer sans décision explicite (Gate G1, §8)**.
3. **Le cœur transactionnel existe mais doit être durci (anomalie P0, A1).**
   L'affectation utilise une transaction Firestore qui empêche la double
   affectation baie/laveur — l'esprit de §8.6 est respecté. En revanche, la
   transaction ne **revérifie pas** la compatibilité de la baie (gabarit,
   catégories) ni la couverture des compétences ni la taille d'équipe :
   ces contrôles vivent uniquement dans l'analyse/UI. Un client bricolé
   pourrait affecter une baie incompatible ou un laveur non compétent.
4. **Zéro test automatisé** au départ (ni unitaires, ni émulateur, ni E2E) et
   **34 fichiers sur 62 dépassent 230 lignes** : la fiabilité du moteur
   (§17) reste à démontrer, et la maintenabilité (§2.3) exige un découpage
   progressif par domaine, pas une réécriture globale.
5. **Conclusion Phase 0 :** fondations réelles et métier fidèle au parcours
   §3 ; prête pour la Phase 1 **après arbitrage G1**. Ne rien supprimer ;
   durcir dans l'ordre : tests du moteur → revérifications transactionnelles
   → découpage des gros fichiers → PWA/perf.

## 2. Architecture actuelle

```
React 19 + TypeScript + Vite 8 (SPA, mobile-first, dark par défaut)
├── src/App.tsx ── routage par onglets (NAV_ITEMS), modales globales
├── src/context/        AuthContext (Firebase Google, rôles, session Gérant PIN)
│                       StationDataContext (onSnapshot temps réel par collection,
│                       cache Dexie, sync des brouillons hors ligne)
│                       ThemeContext
├── src/features/       dashboard · queue · dispatch · bays · customers · team
│                       cash · settings (5 onglets) · new-wash · wash-orders
│                       auth · onboarding · billing · messages · admin/webmaster
├── src/services/       repositories Firestore par domaine (catalog, operations,
│                       finance, station, saas, crm, manager, chat) +
│                       queueService / resourceAllocationService /
│                       washWorkflowService (logique métier pure)
├── src/lib/            firebase, offlineDb (Dexie), format, motion, saasPlans,
│                       managerPermissions, pinCrypto, csvExport
└── src/types/domain.ts ── types métier (429 lignes)
        │
        ▼  appels directs SDK Firebase (aucune API intermédiaire)
Firestore  stations/{stationId}/<collections>   +   firestore.rules (1 139 l.)
Auth       Google (email_verified exigé par les règles pour écrire)
PWA        vite-plugin-pwa : manifest, service worker autoUpdate, précache
Hors ligne Dexie : brouillons de lavage (idempotencyKey) + cache catalogue/baies/équipe
```

Points forts d'architecture : séparation par domaines (`features/` +
`services/`) déjà conforme à l'esprit du §12 ; logique métier pure et
déterministe dans `queueService`, `resourceAllocationService`,
`washWorkflowService` (testable sans Firebase) ; transactions Firestore
`runTransaction` pour les opérations sensibles (création de ticket,
affectation, réaffectation, transitions, paiements, caisse, invitations) ;
règles Firestore strictes (isolation par station via `members`, montants
entiers non négatifs, événements/paiements immuables par défaut-deny,
`affectedKeys().hasOnly(...)` par rôle, timestamps serveur, IDs bornés).

## 3. Stack réelle vs stack de référence (§2.2)

| Couche | Référence (§2.2) | Réel dans le dépôt | Écart |
|---|---|---|---|
| Frontend | React + TS | React 19 + TS (Var. non-`strict`, voir A4) | ✅ |
| Bundler | Vite | Vite 8 (Rolldown) | ✅ |
| UI | Tailwind + shadcn/ui | Tailwind CSS v4, composants maison (`components/ui`) | 🔶 pas de shadcn |
| Animations | Motion for React | `motion` (§14.3 : variantes centralisées dans `src/lib/motion.ts`, `reducedMotion="user"`) | ✅ |
| Données | TanStack Query | Contextes + `onSnapshot` temps réel | 🔶 équivalent fonctionnel |
| Formulaires | RHF + Zod | `useState` + `clampStr/clampInt` maison | 🔶 pas de schémas validés |
| PWA | vite-plugin-pwa | Présent, manifest/icônes/SW/install | ✅ |
| Local | IndexedDB + Dexie | Dexie (brouillons + cache) | ✅ |
| Backend | Node + TS (Fastify/Nest) | **Aucun** (`express` déclaré, jamais importé) | ⬜ → Gate G1 |
| BDD | Neon PostgreSQL | **Firestore** (24 chemins, `firebase-blueprint.json`) | ⬜ → Gate G1 |
| ORM | Drizzle/Prisma | SDK Firestore | ⬜ → Gate G1 |
| Auth | mécanisme Neon à préserver | Firebase Auth Google | ⬜ → Gate G1 (règles + `email_verified`) |
| Tests | Vitest + Playwright | **Aucun** au départ | ⬜ → Phase 1 |

## 4. Couverture fonctionnelle par module du cahier (§4 à §16)

| § | Module | État | Constat (fichiers preuves) |
|---|---|---|---|
| 4.1 | Configuration station | 🔶 | `StationSettingsTab` + onboarding : nom, adresse, ville, commune, tél., devise XOF fixe, horaires, `queueAlertMinutes`, `allocationMode`, pied de reçu. **Logo absent** du modèle `Station`. |
| 4.2 | Catégories véhicules | ✅/🔶 | CRUD + `sizeClass` + `isActive` + `sortOrder` (`CatalogSettingsTab`, `saveVehicleCategory`). **Aucune UI de réorganisation** (montée/descente) malgré le champ ; pas d'icône/image. Désactivation sans suppression ✅. |
| 4.3 | Catégories prestations | ✅/🔶 | CRUD + couleur + désactivation. Pas d'icône/image ; pas de réorganisation UI. |
| 4.4 | Prestations + tarifs | ✅ | `ServiceItem` : prix de base + `pricesByCategory`, durée, équipe min/max, options, `compatibleVehicleCategoryIds` **stocké mais non appliqué** par le moteur d'affectation (A6). Seed démo éditable (`seedStationPreset`, copie par station, jamais réimposée). |
| 4.5 | Forfaits/options | ✅/🔶 | `ServicePackage` (prix propre + `serviceIds`) et options avec prix/durée additionnels. L'expansion forfait→lignes en wizard est à figer par test en Phase 2. |
| 4.6 | Historisation tarifs | ✅ | Snapshot complet à la commande (`OrderServiceSnapshot` : nom/catégorie/prix/durée/options). Modifier un tarif n'affecte pas l'existant. |
| 5 | Baies | ✅/🔶 | CRUD, compatibilités (catégories services + catégories véhicules + gabarit max), 6 statuts, garde anti-désactivation avec affectation active, libération contrôlée avec retour du dossier en file (`catalogRepository`). Équipements = texte libre `equipmentLabel`, pas de liste structurée. |
| 6 | Laveurs/équipes | 🔶 | `Employee` : compétences par `skillServiceIds`, 5 statuts, `maxConcurrentAssignments`, compteurs du jour. **Pas de shifts/planning, pas de niveau de maîtrise, pas de photo, pas de catégories autorisées** (§6.1/§6.3 partiels). |
| 7 | File d'attente | ✅/🔶 | Ticket transactionnel `LAV-AAAA-NNNN` + séquence de file (compteurs station), idempotence client (anti-doublon sync), position **calculée** (poids priorité puis séquence), alerte `queueAlertMinutes`, ETA indicative par simulation de baies, filtres/tris, monter/descendre mobile, changement de priorité motivé et historisé. **Le swap n'écrit aucun événement** (A5) ; pas de collection `queue_entries` (fusionnée dans `washOrders`, voir §5) ; pas de drag desktop (actions mobile présentes). |
| 8 | Affectation | ⚠️ | Analyse déterministe à contraintes dures + scoring + équipes couvrant les compétences (`ResourceAllocationService` pur), suggestions ≤ 6 avec motifs, plan auto sans conflit, modal manuelle vérifiant compatibilité/compétences côté UI, réaffectation historisée, transaction anti-double-réservation. **P0 (A1)** : la transaction ne revérifie pas compatibilité/compétences/taille d'équipe. Dérogation justifiée : non implémentée (le blocage UI fait office de refus). |
| 9 | Workflow lavage | ✅/🔶 | Machine à états `DEFINED` dans `washWorkflowService` (sans `DRAFT`), transitions rejetées en transaction si interdites, démarrage réservé à l'état `ASSIGNED` (baie `RESERVED→OCCUPIED`), contrôle qualité + reprise historisée, libération baie/laveurs dès `READY_FOR_PICKUP` (choix assumé : la baie est libre avant restitution), paiement indépendant du statut ✅. Au démarrage, la transaction ne ré-asserte pas que la baie est toujours liée à la commande (A1-bis, Phase 6). |
| 10 | Modèle de données | 🔶 | Firestore modélise ~90 % du §10 (mapping §5). Manquent : `queue_entries`/`queue_events` séparées, `employee_shifts`, `receipts` (numéro porté par `payments`), règles tarifaires historisées (map + snapshot suffisent fonctionnellement). |
| 11 | API backend | ⬜/🔶 | Pas de REST. Équivalent : fonctions `services/*` (voir mapping §5) + transactions Firestore. Si Gate G1 = Option B, ces fonctions définissent les contrats à porter. |
| 12 | Organisation dossiers | ✅/🔶 | Découpage par domaines déjà en place (`features/`, `services/`, `lib/`, `context/`), mais **34 fichiers > 230 lignes** (A7) et pas de `server/` ni de dossiers `hooks/schemas` par feature (hooks présents en plat). |
| 13 | Écrans | ✅ | Dashboard (KPI temps réel + Recharts), wizard nouveau lavage (3 étapes : véhicule/prestations/récap), file mobile-first, **Centre de dispatch** (file + baies + laveurs + suggestions + auto), plan des baies, équipe, dossier de lavage (chronologie, paiements), caisse (session, partiels, reçus numérotés, clôture avec écart), paramètres en 5 onglets couvrant l'essentiel du §13.9. |
| 14 | Design/Motion | ✅/🔶 | Dark par défaut + clair, cartes/surfaces contrastées, variantes Motion centralisées, navigation basse mobile (`AppShell`). Dette : transitions encore inline par endroits ; bundle unique (A8). |
| 15 | PWA/hors ligne | ✅/🔶 | Manifest complet, icônes (maskable 512 ≈ 620 Ko), SW, bannière hors ligne, installation. Brouillons Dexie avec `idempotencyKey`, tentatives, statut `FAILED`, resync manuelle/auto via bannière : l'allocation n'est **jamais** confirmée hors ligne (conforme §15.2). Limites : seuls les brouillons de création sont en file de synchro ; caches = catalogue/baies/équipe/station (pas les commandes). |
| 16 | Sécurité/permissions | ✅/🔶 | Rôles `OWNER/MANAGER/RECEPTIONIST/WASHER` dans `members`, permissions granulaires Gérant (PIN 5 chiffres, hash salé SHA-256), contrôle UI (`can()`, `NAV_ITEMS`) **et** règles Firestore par rôle/collection. Vigilance : l'administrateur plateforme est un e-mail personnel codé en dur (`src/lib/saasPlans.ts` + `firestore.rules`) ; la session Gérant est une surcouche UI sur la session Firebase du propriétaire (l'autorité réelle reste le rôle `members`) ; le hash PIN est lisible par OWNER/MANAGER et vérifié côté client (modèle de menace à assumer ou à déplacer Phase 1). |

**Hors périmètre du cahier, à préserver mais à encadrer :** SaaS multi-stations
(plans, quotas mensuels contrôlés dans la transaction de création, factures),
portail webmaster/support, messagerie interne. Ces modules ne gênent pas le
métier station ; ils ajoutent la surface critique « e-mail admin codé en dur ».

## 5. Mapping modèle §10 → Firestore actuel (prépare la Gate G1)

| §10 (PostgreSQL) | Réel (Firestore) | Note |
|---|---|---|
| `organizations` / `stations` | `stations/{id}` (+ champs SaaS) | Pas d'entité organisation séparée (station = tenant). |
| `user_profiles` / `station_memberships` | `users/{uid}` + `private/info`, `stations/{id}/members` | PII isolée ✅ |
| `customers` / `vehicles` | `customers`, `vehicles` | Fiches véhicules typées mais **non reliées au parcours** (`vehicleId: ''` à la création) — A6 |
| `vehicle_categories` | `vehicleCategories` | `sizeClass` XS→XL |
| `service_categories` / `services` | `serviceCategories` / `services` | Options embarquées (`options[]`) |
| `service_vehicle_compatibilities` | `services[].compatibleVehicleCategoryIds` | Stocké, non appliqué à l'affectation |
| `service_price_rules` | `services[].pricesByCategory` + `basePriceXof` | Snapshot commande = historique ✅ |
| `service_options` / `service_packages` / `package_services` | `services[].options[]`, `packages` (`serviceIds[]`) | — |
| `bays` + `bay_*` (3 tables) | `bays` (tableaux `compatibleServiceCategoryIds`, `compatibleVehicleCategoryIds`) | Garde activation en transaction |
| `employees` / `employee_skills` / `employee_shifts` | `employees` (`skillServiceIds[]`) | Shifts absents — A6 |
| `wash_orders` / lignes | `washOrders` + `servicesSnapshot[]` | Montants entiers XOF ✅ |
| `queue_entries` / `queue_events` | Champs sur `washOrders` (`queueSequence`, `priority`) + événements commande | Position calculée, jamais stockée ✅ (esprit §7.2) |
| `wash_order_assignments` (+ workers) | `assignments` (`workerIds[]`) + champs actifs dénormalisés | Une affectation active par commande (transaction) |
| `wash_order_events` | `washOrders/{id}/events` | Immuable par règles ✅ |
| `cash_sessions` / `payments` / `receipts` | `cashSessions` / `payments` (`receiptNumber` séquentiel) | Pas de collection `receipts` distincte |

## 6. Anomalies et dettes (priorisées)

### P0 — bloquant pour déclarer le moteur fiable (§17, §8.6)

- **A1 — Revérification transactionnelle incomplète.** Dans
  `assignOrderResourcesAtomic` / `reassignOrderResourcesAtomic`
  (`src/services/operationsRepository.ts`) : la transaction vérifie commande
  `QUEUED`, baie active+`AVAILABLE`, laveurs actifs/disponibles/capacité —
  mais **pas** gabarit/catégories de la baie, **pas** couverture des
  compétences, **pas** taille d'équipe min/max. L'UI (`AllocationModal`)
  bloque ces cas, mais « ne jamais se fier uniquement au frontend » (§8.6).
  Correctif Phase 5 : relire dans la transaction la catégorie véhicule et
  appliquer les mêmes prédicats purs que `resourceAllocationService`
  (snapshot de commande pour services/catégories/tailles d'équipe ;
  documents baies/employés déjà lus). **A1-bis** : au démarrage
  (`IN_PROGRESS`), asserter `bay.currentWashOrderId === orderId` et
  affectation `ACTIVE`.
- **A2 — Aucun test automatisé du moteur.** Ni tests unitaires, ni émulateur
  Firestore (transactions/concurrente §17), ni E2E. Les 10 cas obligatoires
  de §17 ne sont pas rejouables. Correctif Phase 1 : harnais Vitest sur les
  services purs + émulateur Firestore pour `operationsRepository`.
- **A3 — Gate G1 non tranchée** (Firebase actuel vs Neon/PostgreSQL+API du
  §2.2/§10/§11). Tout travail backend, migrations et « contraintes SQL » du
  §8.6 en dépendent. Voir §8.

### P1 — important

- **A4 — Validation/typage.** `tsconfig` sans `strict` ; pas de Zod/RHF
  (validation par `clamp*` dispersée + règles Firestore) ; `lint` =
  `tsc --noEmit` seulement, ESLint limité au plugin Firebase rules.
  `handleFirestoreError` sérialise les erreurs en JSON (messages peu
  lisibles pour l'utilisateur final dans les toasts d'erreur).
- **A5 — File : historique incomplet.** `swapQueueOrder` ne journalise pas
  (contrairement à `PRIORITY_CHANGED`) ; pas de `queue_events` (§7.6/§10.9).
  La réorganisation est un échange adjacent entre commandes de même
  priorité — suffisant mobile, mais à historiser.
- **A6 — Lacunes modèle §6/§10.** Fiches `vehicles` non reliées
  (`vehicleId` toujours vide) ; `employee_shifts` et niveaux de maîtrise
  absents ; compatibilité service↔catégorie véhicule non appliquée ;
  équipements de baie en texte libre ; réorganisation des catégories sans UI.
- **A7 — Fichiers > 230 lignes : 34/62.** Clustering §2.3 :
  `operationsRepository.ts` (765), `NewWashWizard.tsx` (689),
  `CashRegisterView.tsx` (649), `saasRepository.ts` (580),
  `StationDataContext.tsx` (495), `stationRepository.ts` (492),
  `WashOrderDetailModal.tsx` (470), `catalogRepository.ts` (455),
  `AppShell.tsx` (444), `types/domain.ts` (429)… Découpage progressif par
  domaine (Phase 8), **pas** de big-bang.

### P2 — à traiter en phases 8–10

- **A8 — Poids livré.** JS unique ≈ 1 753 Ko (gzip 508 Ko, aucun
  code-splitting des vues) ; précache PWA 23 entrées / 5 541 Kio ;
  `dist/src` ≈ 2,8 Mo (plugin copiant `src/assets` en plus du bundle) ;
  le doublon texte du prompt sous `public/assets/aistudio/Paste_…` est
  déployé publiquement (53 Ko — inutile, à retirer) ; icône maskable 620 Ko.
- **A9 — Hygiène dépôt.** `express`, `dotenv`, `@google/genai` déclarés et
  jamais importés ; script `clean` référençant un `server.js` inexistant ;
  `DRAFT_firestore.rules` doublon octet-à-octet de `firestore.rules`
  (source de vérité ambiguë) ; aucun `README.md` (créé avec ce rapport) ;
  `.env.example` ne documente que Gemini/APP_URL (config Firebase dans
  `firebase-applet-config.json`, clé API publique côté client — normale pour
  Firebase, mais à documenter).
- **A10 — Installation.** `npm install` strict échoue (conflit de peers
  autour de Vite/Recharts) : `--legacy-peer-deps` requis sous npm, ou Bun
  (`bun.lock` seul lockfile, contient `react-is@19.3.1` requis par Recharts).
  Résolutions npm récentes de Firebase demandent Node ≥ 24.12 (avertissements
  sous Node 22) — épingler un lockfile unique en Phase 1.

## 7. Baseline de vérification (2026-12-28, environnement sandbox)

| Commande | Résultat |
|---|---|
| `npm install --legacy-peer-deps` (non persistant : `--package-lock=false`) | ✅ 705 paquets (avertissements moteur Node sur Firebase récent) |
| `npm run lint` (`tsc --noEmit`, TS non-strict) | ✅ Aucune erreur |
| `npm run build` (après ajout local `--no-save` de `react-is`, déjà dans `bun.lock`) | ✅ Build + génération PWA ; avertissement chunk > 500 Ko ; `__dirname` dans `vite.config.ts` signalé comme déprécié |
| Tests du moteur pur (`npm test`, Vitest ajouté en fin de Phase 0) | ✅ 19/19 tests verts : workflow (5), file FIFO/priorités/positions/retard (5), affectation — compatibilités baie, compétences, équipe complémentaire, déterminisme, plan auto sans réutilisation de baie (9) |
| Tests transactions Firestore (émulateur) / E2E Playwright | ⬜ À créer (A2, Phases 1/5/10) |
| Migration / base de données | ⬜ Sans objet à ce stade (Firestore ; Gate G1) |

## 8. Gate G1 — décision plateforme requise avant Phase 1

Le prompt demande Neon/PostgreSQL + API Node (§2.2, §10, §11) **et** impose
de préserver l'existant (§2.1/§19) : « Ne jamais remplacer une implémentation
fonctionnelle sans avoir démontré la nécessité ». Les deux lectures se
réconcilient par un arbitrage explicite du propriétaire :

- **Option A — Conserver Firebase/Firestore (recommandée à court terme).**
  Durcir l'existant : revérifications en transaction (A1), tests émulateur,
  découpage fichiers, validation des entrées critiques. Avantages : zéro
  réécriture, temps réel natif (`onSnapshot`) déjà en production de code,
  transactions anti-conflit déjà là, aucun secret serveur à gérer.
  Inconvénients : écart assumé vs §2.2 ; reporting SQL limité ; verrouillage
  fournisseur ; `firestore.rules` devient la frontière « backend ».
- **Option B — Migrer vers Neon/PostgreSQL + API Node (Fastify) + Drizzle.**
  Conforme au §10/§11 (index partiels uniques anti-double-affectation,
  reporting, migrations versionnées). Coût élevé : réécrire les 8 repositories,
  l'auth, le temps réel (SSE/polling), migrer les données, nouvel hébergement
  et secrets — chantier de plusieurs phases avec risques §19. Le mapping du
  §5 de ce rapport en est le plan de migration.

**Critères suggérés :** données Firestore déjà en production ? besoin de
reporting SQL/comptable avancé ? budget/hébergement serveur ? qui maintient ?
Tant que G1 n'est pas tranchée, les Phases 4–5 se rédigent contre les
**services purs actuels** (contrats stables), ce qui ne bloque pas les tests.

## 9. Plan d'exécution adapté (phases du §18, sans réécriture)

| Phase | Travaux prioritaires issus de l'audit | Critère de sortie |
|---|---|---|
| 1 Fondations | Trancher G1 ; harnais Vitest services purs ✅ amorcé (19 tests, fin Phase 0) + émulateur Firestore à ajouter ; matrice rôles/permissions documentée ; épingler lockfile/Node ; décision validation (schémas partagés entrées critiques) | Tests moteur + émulateur verts en CI locale ; G1 consignée dans `Roadmap.md` |
| 2 Station | Logo station ; UI de réorganisation catégories ; appliquer compatibilité service↔véhicule au wizard ; test forfait→snapshots | Scénario A (§21) rejoué par tests/E2E |
| 3 Baies/Équipe | Équipements structurés si besoin réel ; shifts/maîtrise uniquement si usage confirmé (ne pas sur-modéliser, §19) | Règles de compatibilité testées (§17) |
| 4 File | Événement sur swap (`queue_events` logique) ; tests FIFO/priorités/annulation/positions ; test 2 clients simultanés (émulateur) | Aucun doublon/conflit en concurrence |
| 5 Affectation | **A1** : prédicats purs réutilisés dans les transactions assign/reassign/start ; cas §17 (1 à 10) en tests émulateur ; dérogation motivée si souhaitée | Double affectation impossible même via appels directs |
| 6 Workflow | A1-bis (assertions au démarrage) ; reprise qualité déjà historisée à verrouiller par tests | Transitions interdites rejetées côté données |
| 7 Caisse/Dashboard | Plafonner versement au reste dû + refuser commande annulée en transaction ; reçus (snapshot déjà porté par `payments`) | Cohérence financière (§17) |
| 8 UI/UX | Découper les 34 fichiers > 230 l. par domaine ; lazy-loading des vues ; alléger précache/images ; retirer doublon `public/...Paste…` et `DRAFT_firestore.rules` | Fichiers cibles ≤ 230 l. ; budget bundle tenu |
| 9 PWA/Sync | Tests perte connexion/reconnexion/conflit ; délais de resync ; icônes optimisées | §17 PWA rejoué sur Android |
| 10 QA | Playwright parcours A→G (§21) sur émulateur ; audits sécu/perf/responsive ; doc API/migration/sauvegarde (§20) | Rapport distinguant terminé/testé/partiel/bloqué |

## 10. À préserver impérativement (ne pas réécrire)

Transactions `createWashOrderAtomic`, `assign/reassign…Atomic`,
`transitionWashOrderAtomic`, `recordPaymentAtomic` ; prédicats purs de
`resourceAllocationService`/`queueService`/`washWorkflowService` ;
snapshots tarifaires ; garde anti-désactivation des baies ;
`firestore.rules` + `security_spec.md` ; brouillons Dexie idempotents ;
Centre de dispatch ; seed de catalogue par station ; quotas SaaS en
transaction. Toute évolution passe par les tests de la Phase 1 (§19.5/§19.7).

---

*Phase 0 terminée. Prochaine étape : arbitrage Gate G1, puis Phase 1
(fondations + harnais de tests du moteur). Aucune suppression massive
n'est proposée ; les seuls retraits candidats (A8/A9) sont des doublons
sans usage, à confirmer en Phase 8.*

---

## Addendum post-Phase 0 (2026-12-28) — Gate G1 et correctif A1

- **Gate G1 tranchée par le propriétaire : Option A** (Firebase/Firestore
  conservé et durci ; Neon/PostgreSQL écarté pour l'instant). Le §8 ci-dessus
  demeure le contexte historique de la décision.
- **A1/A1-bis corrigés** : validateur pur partagé
  `src/services/assignmentValidation.ts`, invoqué dans les transactions
  d'affectation/réaffectation (relecture de la catégorie véhicule en
  transaction) et assertion d'affectation valide au démarrage ;
  `AllocationModal` borne aussi la sélection manuelle au `maxTeamSize`.
  Couverture : `assignmentValidation.test.ts` (7 tests) — suite totale
  26/26 verte. Reste le rejeu sur émulateur Firestore (Java ≥ 21 requis,
  absent de l'environnement d'audit) pour la concurrence du §17.
- **A10 résolu en pratique** : `bun install` (lockfile canonique) synchronise
  Vitest et les peers (`react-is`) ; build vert sans installation `--no-save`.
- **Matrice rôles/permissions** publiée dans `docs/ROLES_PERMISSIONS.md`.
