# Phase 10 — QA complète et rejeu émulateur

**Date :** 2026-12-28 · **Périmètre :** vérification finale des Phases 0–9,
hygiène dépendances, et rejeu concurrence sous émulateur Firestore
« si Java disponible » (critère de la phase).

## 1. Résultats — vérifications sandbox (exécutées le 2026-12-28)

| Contrôle | Résultat |
|---|---|
| `npm run lint` (`tsc --noEmit`) | ✅ aucune erreur |
| `npm test` (Vitest) | ✅ **122/122** — pricing 13, assignmentValidation 13, allocation 19, queue 9, paymentMath 6, washWorkflow 5, pendingDraftsSyncPolicy 10, vehicleLabel 5, categoryVisuals 5, format 9, equipments 3, pinCrypto 6, csvExport 5, managerPermissions 4, saasPlans 10 (+ suite §19 : équipements, niveaux, quarts) |
| `npm run build` | ✅ précache **58 entrées** (5589.72 KiB), chunks vendor/lazy séparés |
| Fichiers > 230 lignes | ✅ **0** (plus gros : 228 l.) |
| TODO/FIXME réels dans `src/` | ✅ 0 (une seule chaîne `INV-XXXX-XXXX` de placeholder) |
| `console.log` dans `src/` | ✅ 0 |
| Smoke serveur dev (redémarré sur code actuel) | ✅ `GET /`, `/src/main.tsx`, `/src/App.tsx` → 200, titre/méta FR corrects, zéro erreur serveur |

### Hygiène dépendances (résidu A8/A9, soldé en Phase 10)

- **Retirés** (zéro référence dans le code, sous-chemins inclus) :
  `express`, `@google/genai`, `dotenv`, `@types/express`, `autoprefixer`.
- **Épinglé proprement** : `react-is@^19.3.1` ajouté aux dépendances
  (Recharts en a besoin ; il n'était installé que via `--no-save`).
- **`package-lock.json` committé** pour la première fois : l'arbre
  d'installation est désormais reproductible (`npm ci` possible).
- ⚠️ Leçon : `motion` a été retiré par erreur puis réinstallé — il est
  utilisé via le sous-chemin `motion/react` (`QueueView`, `QueueOrderCard`,
  `lib/motion.ts`) que le grep du module racine ne voyait pas. `tsc` a
  détecté l'absence immédiatement ; lint de nouveau ✅ après restauration.
- `vite.config.ts` : suppression des deux `__dirname` (plugin de copie
  build + alias `@`) au profit de `process.cwd()` — l'avertissement Vite
  « configLoader natif » a disparu des logs dev et build.

### Mode émulateur branché (préparation du rejeu)

- `firebase.json` : section `emulators` ajoutée (Auth **9099**,
  Firestore **8080**, UI activée). Aucun effet sur les déploiements hosting.
- `src/lib/firebase.ts` : connexion aux émulateurs **uniquement** si
  `VITE_FIREBASE_EMULATOR=1` (gardée, inactive en production et en tests).

### Java / émulateur dans le sandbox : impossible (3 tentatives)

1. `java` absent du système (`/usr/lib/jvm` vide, aucun binaire trouvé).
2. Téléchargement d'un JRE Temurin 21 depuis GitHub : la redirection
   (≈ `objects.githubusercontent.com`) est filtrée par le proxy du sandbox
   (erreur SSL 35) — seuls `github.com`, `codeload`, `api.github.com`,
   npm et PyPI sont joignables.
3. Les dépôts apt ne sont pas joignables non plus (même liste blanche).

**Le rejeu concurrence réel reste donc à exécuter sur un poste disposant
de Java ≥ 21** — procédure complète au §3. C'est le même report qu'aux
Phases 5, 6, 7, 8, 9 (astérisques de la roadmap).

## 2. Checklist fonctionnelle (à jouer sur Firebase réel ou émulateur)

### Authentification, rôles, station

- [ ] Connexion Google ; compte sans `email_verified` refusé.
- [ ] Création de station (seed preset appliqué) puis jonction par invitation.
- [ ] PIN manager : bon PIN ouvre la session, mauvais PIN refusé, aperçu
      limité aux écrans de sa matrice de permissions (cf.
      `docs/ROLES_PERMISSIONS.md`).
- [ ] Matrice OWNER / MANAGER / RECEPTIONIST / WASHER respectée sur
      file, allocation, workflow, caisse, Paramètres.
- [ ] Logo de station : URL `https://…` acceptée, `data:` refusée ;
      photo d'employé idem (exige `firebase deploy --only firestore:rules`).

### Parcours commande (en ligne)

- [ ] Création : ticket `LAV-AAAA-NNN` séquentiel, snapshots prix/durée figés.
- [ ] Deux créations simultanées (2 onglets) : aucun ticket en double.
- [ ] Allocation assistée (suggestions) et manuelle ; incompatibilités
      bloquantes ; **override** avec motif ≥ 8 caractères accepté
      (motif persisté sur l'affectation + événement d'audit), motif court refusé.
- [ ] Workflow complet QUEUED → ASSIGNED → IN_PROGRESS → QUALITY_CHECK →
      READY_FOR_PICKUP → DELIVERED ; transition interdite refusée ;
      baie libérée à READY ; le laveur ne peut pas démarrer sans écraser
      l'événement qualité (bug Phase 6).
- [ ] Réordonnancement de file : positions recalculées, échange historisé.

### Caisse et paiements

- [ ] Ouverture/clôture de session, totaux par mode de paiement.
- [ ] Paiement partiel = PARTIAL ; trop-perçu refusé **dans la transaction** ;
      commande annulée non payable ; montant ≤ 0 refusé.
- [ ] Deux paiements concurrents sur la même commande : total jamais > dû.

### Hors ligne (Phase 9)

- [ ] Réseau coupé → création enregistrée en brouillon Dexie, bannière visible,
      **aucune baie réservée** tant que non confirmé.
- [ ] Reconnexion → rejeu automatique, commande créée une seule fois
      (même clé d'idempotence, un seul ticket).
- [ ] Échecs répétés simulés (ex. règle refusant l'écriture) : backoff
      visible dans Paramètres (« reprise auto HH:MM »), journal des
      tentatives, plafond auto atteint → reprise uniquement via le bouton
      manuel « Synchroniser ».
- [ ] Brouillon `SYNCING` interrompu (fermeture d'onglet pendant l'envoi) :
      repris au prochain démarrage.
- [ ] Plus de 200 journaux/station : purge automatique aux 200 plus récentes.

### Concurrence (le cœur du rejeu émulateur, §3)

- [ ] Deux assignations simultanées sur la même baie : une seule réussit,
      l'autre reçoit l'erreur métier prévue (jamais de double occupation).
- [ ] Assignation + désactivation de la baie en parallèle : garde-fou respecté.
- [ ] Rejeu du **même brouillon** par deux onglets reconnectés en même temps :
      une seule commande créée (idempotence transactionnelle).
- [ ] Transition d'état concurrente (ex. démarrage + annulation) :
      `ALLOWED_TRANSITIONS` appliqué une seule fois, état final cohérent.

### PWA

- [ ] Installation sur l'écran d'accueil (Android/iPhone/desktop).
- [ ] Nouvelle version déployée pendant une session ouverte : l'onglet
      recharge proprement une seule fois (jamais au premier chargement).

## 3. Rejeu émulateur — procédure poste local

Prérequis : **Java ≥ 21**, Node ≥ 22. Aucun autre outil : `firebase-tools`
est invoqué via `npx` par le script dédié.

### 3.1 Rejeu automatisé (suite codée le 2026-12-28, A2)

`emulator-tests/` contient 23 tests d'intégration qui exercent les **vrais
services transactionnels** et les **vraies règles** contre l'émulateur
(`@firebase/rules-unit-testing` v6, projet démo jetable `demo-lavoplay` —
jamais le projet de production) :

- `assign.test.ts` — affectation atomique : happy path, équipement requis
  manquant refusé en transaction, niveau insuffisant refusé sans motif /
  accepté avec dérogation tracée, laveur hors quart refusé, borne d'équipe
  jamais dérogable, **concurrence** (même baie / même laveur saturé : une
  seule affectation gagne).
- `reassign.test.ts` — quarts en réaffectation : nouveau laveur hors poste
  refusé, laveur déjà affecté conservé malgré la fin de quart.
- `queue-swap.test.ts` — réordonnancement transactionnel de la file (§7.6) :
  échange de séquences + événements `QUEUE_REORDERED` (glisser-déposer
  desktop et boutons ↑↓ partagent cette transaction).
- `payment-transition.test.ts` — encaissement (reste dû exact accepté,
  sur-paiement et commande annulée refusés, reçu séquentiel) et transitions
  (démarrage OK, transition interdite refusée).
- `rules.test.ts` — validateurs §19/A6 : `schedule` (≤ 3 clés), `skillLevels`,
  `equipmentIds`, `requiredSkillLevel` 1-3, `visitCount` (négatif refusé,
  incrément accepté), `overrideReason` ≤ 240, lecture anonyme refusée,
  icône/image de catégorie véhicule (§4.2).

```bash
npm run test:emulator
# = npx firebase-tools emulators:exec --project demo-lavoplay
#     --only firestore,auth "npx vitest run --config vitest.emulator.config.ts"
```

L'émulateur démarre, la suite joue, tout s'éteint avec le code de sortie
des tests. Hors sandbox, lancement sans émulateur = échec immédiat
`ECONNREFUSED 127.0.0.1:8080` (vérifié le 2026-12-28 : les 23 tests se
collectent et échouent uniquement à la connexion).

**Tentative d'exécution dans le sandbox (2026-12-28, suite)** : la moitié
« Java » du blocage est désormais contournable — le package PyPI
**`jdk4py`** embarque un JRE Temurin complet (wheel manylinux, ici la
25.0.5.1) : `pip install jdk4py` puis `JAVA_HOME`/`PATH` depuis
`jdk4py.JAVA_HOME` donnent un `java -version` fonctionnel (vérifié).
En revanche la seconde moitié demeure : `firebase-tools` (16.x, installé
via npm) télécharge le jar officiel
`cloud-firestore-emulator-v1.23.0.jar` depuis
**`storage.googleapis.com`**, hôte que le proxy du sandbox rejette
(erreur SSL 35, `http=000`) — confirmé par requête directe. Le rejeu
reste donc à exécuter sur le poste local (internet libre). Astuce
réutilisable sur un poste sans JDK : installer `jdk4py` via pip et
exporter `JAVA_HOME` avant `npm run test:emulator`.

### 3.2 Rejeu manuel dans le navigateur (checklist §2)

```bash
npx firebase-tools emulators:start            # Auth 9099 · Firestore 8080 · UI Emulator
VITE_FIREBASE_EMULATOR=1 npm run dev           # app branchée sur les émulateurs
```

Puis jouer la checklist du §2 en entier dans le navigateur (l'UI Emulator
permet de vérifier les documents créés). Points d'attention :

- L'émulateur Firestore sert par défaut la base **`(default)`** ; si
  `firebase-applet-config.json` pointe une base nommée, utiliser un
  projet/config de test jetable pour le rejeu (ne jamais pointer
  l'émulateur sur le projet de production).
- Les règles déployées localement sont celles de `firestore.rules`
  (l'émulateur les charge depuis `firebase.json`) : c'est l'occasion de
  valider `logoUrl`, `photoUrl` et `Assignment.overrideReason` **avant**
  le déploiement en production.
- Pour simuler la concurrence : ouvrir l'app dans deux fenêtres et
  déclencher les actions du §2 « Concurrence » au même moment ;
  consommer la file réseau « offline/online » de DevTools pour le rejeu
  de brouillons.

## 4. Anomalies restantes (inchangées, tracées dans l'audit Phase 0)

- **A2** — suite émulateur codée le 2026-12-28 (23 tests, §3.1) ; reste le **rejeu effectif sur poste Java ≥ 21** (`npm run test:emulator`) et la checklist manuelle navigateur (§2/§3.2).
- **A4 (P1)** — ✅ **Résolu le 2026-12-28 (post-Phase 10)** :
  `"strict": true` activé dans `tsconfig.json`. Le code passait déjà
  `--strict` avec zéro erreur (les découpages typés des Phases 1–8
  avaient rendu le typage explicite partout) ; lint re-vérifié ✅.
  Même jour, passe bonus sur choix explicite : les 59 erreurs de
  `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` ont été
  corrigées (élargissements `| undefined` des seuls types d'entrée
  dont les implémentations traitent déjà l'`undefined` comme absent,
  gardes honnêtes aux accès indexés, `?? null`/`?? false` aux
  coalescences) et les deux flags sont désormais **activés** dans
  `tsconfig.json` — lint vert, tests 58/58, build OK. Aucun
  changement de comportement.
- **A6 (P1)** — ✅ **Résolu le 2026-12-28 (passes 1–2 + finitions)** :
  registre de véhicules branché de bout en bout — lecture par client
  (`listVehiclesByCustomer`), sélecteur dans l'assistant (remplissage
  automatique catégorie/marque/modèle/plaque, lien annulé dès édition
  manuelle), `vehicleId` persisté sur les commandes en ligne **et**
  les brouillons hors ligne (contrôle d'existence en transaction),
  gestion (ajout/édition) depuis la fiche client. **Finitions
  (même jour)** : compteur `visitCount` par véhicule — règles
  `vehicles` étendues (`visitCount`, `isOptInt`) et incrément
  **best-effort après transaction** (un refus de règles pré-déploiement
  perd l'incrément, jamais la commande) ; création automatique du
  véhicule à la réception pour un client existant en saisie libre,
  en ligne comme au rejeu hors ligne, anti-doublon par plaque
  (`createVehicleIfAbsent`). Reste non modélisé, choix assumés (§19) :
  quarts de travail. (Équipements structurés, compétences fines et
  quarts : tous résolus le 2026-12-28 — le §19 est soldé, voir roadmap.)
- **Action externe toujours requise** :
  `firebase deploy --only firestore:rules` (sinon les écritures
  `logoUrl` / `photoUrl` / `overrideReason` / `visitCount` /
  `equipmentIds` / `skillLevels` / `requiredSkillLevel` / `schedule`
  échouent en production avec
  des erreurs désormais lisibles).

## 5. Verdict

Phases **0 à 10 bouclées côté sandbox** : lint ✅, tests 122/122 ✅,
build ✅ (précache 59), zéro fichier > 230 l., dépendances nettoyées et
épinglées, lockfile versionné, TypeScript `strict` + flags bonus activés (A4 soldée),
suite émulateur A2 codée (23 tests, rejeu sur poste Java restant, §3.1).
Les seuls restes sont des actions poste local / externes : rejeu émulateur (§3)
et déploiement des règles Firestore. Le `README.md` a été synchronisé avec
l'état final le 2026-12-28 (Gate G1 tranchée, scripts dont `test:emulator`,
procédure de déploiement rules-first) ; balayage final sans TODO ni
`console.log` dans `src/`, et aucune trace du projet émulateur dans le bundle.
