# LavoFlow — Gestion intelligente de station de lavage automobile

Application **mobile-first installable (PWA)** pour digitaliser une station de
lavage en Côte d'Ivoire : réception d'un véhicule, file d'attente intelligente
(FIFO + priorités), **Centre de dispatch** (affectation transactionnelle
baie + laveurs compétents, anti-double-réservation), suivi du lavage et
contrôle qualité, caisse FCFA, statistiques. Interface en français, montants
en **XOF entiers**.

> Le cahier des charges complet et le **suivi d'exécution par phases** sont
> dans [`Roadmap.md`](./Roadmap.md). L'audit de la Phase 0 est dans
> [`docs/PHASE_0_AUDIT.md`](./docs/PHASE_0_AUDIT.md).

## Stack actuelle

- **Frontend** : React 19 + TypeScript + Vite 8, Tailwind CSS v4, Motion for React
- **Données / temps réel** : Firebase Auth (Google) + **Firestore**
  (`onSnapshot`), règles `firestore.rules` (isolation par station)
- **Hors ligne / PWA** : `vite-plugin-pwa` (manifest, service worker),
  Dexie/IndexedDB (brouillons de lavage avec clé d'idempotence, cache catalogue)
- **Tests** : Vitest — 122 tests unitaires du moteur métier pur (file,
  affectation, workflow, prix, caisse, hors-ligne, véhicules) + suite
  émulateur `emulator-tests/` (23 tests transactionnels et de règles,
  exécution sur poste Java ≥ 21)

✅ **Gate G1 tranchée (Phase 0 — Option A)** : la stack de référence du
cahier prévoyait un backend Node + Neon PostgreSQL ; l'audit a conclu au
maintien de **Firebase Auth + Firestore**, durci ensuite phase par phase
(revérifications transactionnelles côté données, règles par station et
par rôle, TypeScript `strict` complet). Aucune migration PostgreSQL n'est
engagée — voir l'audit Phase 0 (§8 et addendum).

## Démarrage

Prérequis : Node ≥ 22 (voir `engines` dans `package.json`). Le lockfile
npm est versionné (`package-lock.json`) ; `bun.lock` reste présent pour
Bun. Avec npm, l'installation stricte échoue sur un conflit de peers
connu, utiliser :

```bash
npm install --legacy-peer-deps   # équivalent Bun : bun install
npm run dev                      # http://localhost:3000
```

La configuration Firebase est lue depuis `firebase-applet-config.json`
(projet du dépôt). Sans compte Google autorisé sur ce projet, l'écran de
connexion s'affichera mais aucune donnée station ne sera chargée.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Serveur de développement Vite (port 3000, hôte 0.0.0.0) |
| `npm run build` | Build production + génération du service worker PWA |
| `npm run preview` | Prévisualiser le build |
| `npm run lint` | Vérification de types (`tsc --noEmit`) |
| `npm test` | Tests Vitest du moteur métier (122 tests) |
| `npm run test:emulator` | Rejeu émulateur complet — **Java ≥ 21 requis** sur le poste (23 tests ; voir `docs/PHASE_10_QA.md` §3) |

## Mise en production

```bash
firebase deploy --only firestore:rules   # 1. règles d'abord
npm run build                            # 2. build PWA
firebase deploy --only hosting           # 3. hébergement
```

⚠️ Les règles actuelles couvrent les champs ajoutés par les dernières
phases (`equipmentIds`, `skillLevels`/`requiredSkillLevel`, `schedule`,
`visitCount`, icônes/images de catégories…). Tant qu'elles ne sont pas
déployées, les écritures de ces champs sont refusées en production
(erreur lisible, aucune perte de données) : **déployez les règles avant
de publier un build qui les écrit**.

## Structure

```
src/
├── features/   # écrans par domaine (dashboard, queue, dispatch, bays, cash…)
├── services/   # repositories Firestore + logique métier pure testée
├── context/    # authentification, données station temps réel, thème
├── components/ # layout + UI réutilisable
├── lib/        # firebase, Dexie hors ligne, formatage, Motion, plans SaaS
└── types/      # modèle métier partagé (types/domain/)
```

Règles de sécurité des données : voir [`security_spec.md`](./security_spec.md) ;
schéma Firestore : [`firebase-blueprint.json`](./firebase-blueprint.json).
