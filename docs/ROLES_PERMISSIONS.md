# Rôles et permissions (§16) — contrat d'autorisation

> Décision **Gate G1 = Option A** (2026-12-28, validée par le propriétaire) :
> Firebase/Firestore conservé. L'autorisation est donc assurée par
> `firestore.rules` (frontière réelle) + le gating UI (`AuthContext.can()`,
> `NAV_ITEMS`). Toute évolution d'une règle ci-dessous doit mettre à jour
> ce document et les tests concernés (§19.6).

## 1. Rôles de station (`stations/{id}/members/{uid}.role`)

Source de vérité : document `members` de l'utilisateur connecté.
Isolation (§16) : aucun accès aux collections d'une station sans membership
`ACTIVE` (sauf lecture `stations` du propriétaire / admin plateforme).

| Capacité | OWNER | MANAGER | RECEPTIONIST | WASHER |
|---|:---:|:---:|:---:|:---:|
| Paramètres station (nom, horaires, file…) | ✅ | — (compteurs seuls) | — (compteurs seuls) | — |
| Membres : rôles/statuts | ✅ | — | — | — |
| Gérants PIN : création | ✅ | — | — | — |
| Catalogue (catégories, services, tarifs, forfaits) | ✅ | ✅ | — | — |
| Baies : création / configuration | ✅ | ✅ | — | — |
| Baies : changement de statut simple | ✅ | ✅ | ✅ (champs limités) | ✅ (champs limités) |
| Employés/laveurs : création / compétences | ✅ | ✅ | — | — |
| Employés : statut présence | ✅ | ✅ | ✅ (champs limités) | ✅ (champs limités) |
| Clients & véhicules | ✅ | ✅ | ✅ | — |
| Créer un lavage (ticket + file) | ✅ | ✅ | ✅ | — |
| File : priorité / réordonnancement | ✅ | ✅ | ✅ | — (UI file seule) |
| Affecter / réaffecter (transaction) | ✅ | ✅ | — | — |
| Démarrer / étapes de lavage | ✅ | ✅ | champs limités¹ | champs limités¹ |
| Contrôle qualité, prêt, livraison | ✅ | ✅ | livraison² | — |
| Annuler | ✅ | ✅ | ✅ (champs limités¹) | — |
| Encaisser / caisse (ouverture, clôture) | ✅ | ✅ | ✅ | — |
| Champs paiement d'une commande | ✅ | ✅ | ✅ | — |
| Voir audit logs, managers, messages internes | ✅ | ✅ | — | — |
| Support plateforme (threads) | ✅ | ✅ | — | — |
| Abonnement SaaS (demandes de billing) | ✅ | — | — | — |

¹ Règles par champs (`affectedKeys().hasOnly(...)`) : WASHER =
`status, startedAtMs, qualityCheckAtMs, actualDurationMinutes, notes` ;
RECEPTIONIST (opérationnel) = `status, deliveredAtMs, notes` ;
les champs paiement (`paymentStatus, amountPaidXof`) sont un branche
séparée OWNER/MANAGER/RECEPTIONIST. États terminaux `DELIVERED/CANCELLED` :
toute transition hors paiement réservée à OWNER.
² Via les champs limités ci-dessus (pas de contrôle qualité).

Écarts assumés vs §16 (état actuel, à durcir si le propriétaire l'exige) :
MANAGER peut écrire le catalogue (règles `OWNER/MANAGER` sur
`services/packages/…`) alors que §16 le limite à la supervision ;
la branche UI `can()` pour un MANAGER Firebase renvoie toujours `true`.

## 2. Session Gérant par PIN (surcouche UI)

Profil séparé (`stations/{id}/managers`, PIN 5 chiffres hashé SHA-256 salé,
vérifié côté client via `findManagerByPin`). Elle s'ouvre **par-dessus** la
session Firebase du propriétaire/gérant : l'autorité réelle reste le rôle
`members` du compte connecté ; les permissions ci-dessous ne gouvernent que
l'UI (onglets `NAV_ITEMS.requiredPermission` + `can()`). Presets dans
`src/lib/managerPermissions.ts` : **FULL** (tout), **SHIFT_LEAD** (chef de
piste : pas de caisse/catalogue/support), **CASHIER** (chef de caisse :
commandes, clients, caisse, rapports).

| Permission | FULL | SHIFT_LEAD | CASHIER |
|---|:---:|:---:|:---:|
| `canCreateOrder` | ✅ | ✅ | ✅ |
| `canManageQueue` | ✅ | ✅ | — |
| `canDispatch` | ✅ | ✅ | — |
| `canManageBays` | ✅ | ✅ | — |
| `canManageCustomers` | ✅ | ✅ | ✅ |
| `canManageWashers` | ✅ | ✅ | — |
| `canHandleCash` | ✅ | — | ✅ |
| `canViewReports` | ✅ | ✅ | ✅ |
| `canEditCatalog` | ✅ | — | — |
| `canContactSupport` | ✅ | — | — |

Modèle de menace à assumer : les hash/sels PIN sont lisibles par
OWNER/MANAGER (règles sur `managers`) ; un PIN à 5 chiffres reste
brute-forçable hors ligne si un hash fuit. Acceptable uniquement parce que
la session PIN n'élève aucun droit au-delà du compte Firebase déjà connecté.

## 3. Administrateur plateforme (webmaster)

E-mail codé en dur aux deux endroits (`PLATFORM_ADMIN_EMAIL` dans
`src/lib/saasPlans.ts`, `isPlatformAdmin()` dans `firestore.rules`) :
approbation des demandes d'abonnement, factures, suspension de stations,
lecture toutes stations. **À migrer** vers un custom claim Firebase ou un
document de configuration à accès restreint (Phase 10) ; tout changement
d'e-mail doit toucher les deux endroits simultanément.

## 4. Invariants vérifiés par les règles (rappel)

- Écritures : `email_verified == true`, timestamps serveur
  (`createdAt/updatedAt == request.time`), IDs bornés, formes validées
  (`isValid*`), montants XOF entiers ≥ 0.
- Événements de commande et paiements : **immuables** (aucune règle
  update/delete → défaut deny). Historique non supprimable (§10.9).
- Création de lavage bloquée si station suspendue (quota SaaS) ; séquences
  ticket/file/reçu incrémentées en transaction par les rôles autorisés.
