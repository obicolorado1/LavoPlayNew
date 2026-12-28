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
- **Tests** : Vitest (moteur métier pur : file, affectation, workflow)

⚠️ **Décision en attente (Gate G1, Phase 1)** : la stack de référence du
cahier prévoit un backend Node + Neon PostgreSQL. L'application actuelle
fonctionne entièrement sur Firebase. Aucune migration n'est engagée sans
validation explicite — voir l'audit Phase 0 (§8).

## Démarrage

Prérequis : Node 22+ (ou Bun). Le lockfile historique est `bun.lock` ;
avec npm, l'installation stricte échoue sur un conflit de peers, utiliser :

```bash
npm install --legacy-peer-deps   # ou : bun install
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
| `npm test` | Tests Vitest du moteur métier (file, affectation, workflow) |

## Structure

```
src/
├── features/   # écrans par domaine (dashboard, queue, dispatch, bays, cash…)
├── services/   # repositories Firestore + logique métier pure testée
├── context/    # authentification, données station temps réel, thème
├── components/ # layout + UI réutilisable
├── lib/        # firebase, Dexie hors ligne, formatage, Motion, plans SaaS
└── types/      # modèle métier partagé (domain.ts)
```

Règles de sécurité des données : voir [`security_spec.md`](./security_spec.md) ;
schéma Firestore : [`firebase-blueprint.json`](./firebase-blueprint.json).
