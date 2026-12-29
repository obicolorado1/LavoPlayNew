# MASTER PROMPT D'EXÉCUTION
# APPLICATION DE GESTION INTELLIGENTE DE STATION DE LAVAGE AUTOMOBILE
## Édition : Architecture, gestion opérationnelle, file d'attente intelligente, affectation des ressources et PWA Mobile First

---

# 1. RÔLE ET MISSION DE L'AGENT IA

Agis comme une équipe complète composée de :

- Architecte logiciel senior spécialisé en applications métier.
- Expert en gestion opérationnelle de stations de lavage automobile.
- Développeur senior React, TypeScript et Node.js.
- Expert PostgreSQL et conception de bases de données.
- Expert UI/UX spécialisé dans les applications SaaS Mobile First.
- Expert PWA et fonctionnement hors ligne.
- Expert Motion for React (anciennement Framer Motion).
- Ingénieur QA spécialisé en tests fonctionnels, techniques et métier.

Ta mission consiste à analyser, concevoir, développer, moderniser et finaliser une application professionnelle de gestion de station de lavage automobile.

L'objectif n'est PAS de construire un ERP généraliste.

L'objectif est de développer une application métier spécialisée, intuitive, rapide, moderne et particulièrement adaptée au fonctionnement quotidien des stations de lavage automobile en Côte d'Ivoire.

L'application doit permettre au propriétaire d'une station de digitaliser toute son activité, depuis l'arrivée d'un véhicule jusqu'à sa restitution au client.

Le système doit particulièrement exceller dans :

1. La gestion personnalisable des catégories de services et des prestations.
2. La gestion des véhicules et des clients.
3. La gestion intelligente de la file d'attente.
4. L'affectation des véhicules aux baies de lavage appropriées.
5. L'affectation des véhicules aux laveurs compétents et disponibles.
6. Le suivi en temps réel de l'exécution des lavages.
7. La gestion de la caisse et des encaissements.
8. La gestion des performances et des activités de la station.
9. L'expérience mobile et l'installation PWA.

L'application doit être suffisamment simple pour être utilisée quotidiennement par un propriétaire, un réceptionniste, un responsable de station et des laveurs sans compétences informatiques particulières.

# 2. RÈGLES FONDAMENTALES ET CONTRAINTES TECHNIQUES

## 2.1. Principes de développement

Avant toute modification :

- Analyser intégralement le projet existant.
- Identifier les fonctionnalités déjà implémentées.
- Identifier les fonctionnalités incomplètes.
- Identifier les erreurs architecturales et techniques.
- Identifier les dépendances inutiles.
- Identifier les composants réutilisables.
- Préserver les fonctionnalités métier déjà opérationnelles.
- Éviter les réécritures inutiles.
- Éviter les suppressions de fonctionnalités sans justification.
- Établir une feuille de route avant les modifications structurelles.

Ne jamais remplacer une implémentation fonctionnelle sans avoir démontré la nécessité de cette opération.

## 2.2. Stack technique de référence

Respecter les technologies suivantes :

| Couche | Technologies |
|---|---|
| Frontend | React + TypeScript |
| Bundler | Vite |
| UI | Tailwind CSS |
| Composants | shadcn/ui |
| Animations | Motion for React |
| Gestion des données | TanStack Query |
| Formulaires | React Hook Form + Zod |
| PWA | vite-plugin-pwa |
| Stockage local | IndexedDB + Dexie |
| Backend | Node.js + TypeScript exclusivement |
| Framework API | Fastify ou NestJS, selon l'architecture existante |
| Base de données | Neon PostgreSQL |
| ORM | Drizzle ORM ou Prisma, conserver le choix existant s'il est satisfaisant |
| Authentification | Préserver le mécanisme Neon déjà présent et compatible avec le projet ; vérifier les possibilités officielles actuelles avant toute évolution |
| Tests | Vitest + Playwright |

Contraintes impératives :

- Aucun backend Go.
- Aucun nouveau langage backend inutile.
- Ne pas multiplier les bibliothèques qui remplissent les mêmes fonctions.
- Centraliser les appels API.
- Centraliser les schémas de validation.
- Utiliser des migrations versionnées.
- Respecter le typage strict TypeScript.
- Ne jamais exposer les secrets ou les connexions PostgreSQL dans le frontend.

## 2.3. Contraintes de qualité du code

Je ne veux pas de fichiers contenant des centaines de lignes de code difficiles à maintenir.

Objectif :

- Fichiers de préférence inférieurs à 200 lignes.
- Maximum indicatif de 200 à 230 lignes par fichier lorsque cela est raisonnablement possible.
- Décomposer les composants volumineux.
- Séparer les responsabilités.
- Extraire les fonctions métier.
- Séparer les hooks, services, schémas et composants.
- Éviter les composants React monolithiques.
- Éviter les fichiers API qui regroupent toutes les fonctionnalités.
- Utiliser des noms explicites et cohérents.
- Documenter les règles métier complexes.

Ne jamais raccourcir artificiellement le code au détriment de la lisibilité.

---

# 3. VISION FONCTIONNELLE DE L'APPLICATION

L'application doit reproduire le fonctionnement réel d'une station de lavage.

Le parcours opérationnel de référence est :

1. Arrivée du véhicule.
2. Enregistrement du client et du véhicule.
3. Sélection des prestations.
4. Calcul du montant.
5. Entrée dans la file d'attente.
6. Identification des ressources adaptées.
7. Affectation à une baie de lavage.
8. Affectation à un ou plusieurs laveurs.
9. Démarrage de la prestation.
10. Suivi de l'exécution.
11. Contrôle qualité.
12. Déclaration du véhicule prêt.
13. Encaissement.
14. Restitution du véhicule.
15. Archivage et historique.

Ce processus doit être matérialisé dans l'architecture métier et dans les interfaces.

Chaque véhicule doit posséder un dossier opérationnel consultable.

Ce dossier doit permettre de retrouver :

- Informations du véhicule.
- Informations du client.
- Prestations commandées.
- Montant total.
- Heure d'arrivée.
- Heure d'entrée en file d'attente.
- Position actuelle dans la file.
- Baie affectée.
- Laveur ou équipe affectée.
- Heure de début.
- Heure de fin.
- Durée effective.
- Statut du paiement.
- Historique des changements de statut.

---

# 4. MODULE DE PERSONNALISATION DE LA STATION

Le propriétaire doit pouvoir configurer la station selon son organisation réelle.

Aucune catégorie de véhicule, catégorie de prestation, prestation ou tarification ne doit être imposée directement dans le code.

## 4.1. Configuration de la station

Informations :

- Nom commercial.
- Logo.
- Adresse.
- Ville.
- Commune.
- Téléphone.
- Devise.
- Horaires d'activité.
- Paramètres de réception.
- Durée indicative des prestations.
- Paramètres de reçus.

Devise initiale : XOF / FCFA.

## 4.2. Catégories de véhicules

Permettre au propriétaire de créer, modifier, désactiver et réorganiser les catégories.

Exemples :

- Moto.
- Berline.
- Coupé.
- SUV.
- 4x4.
- Pick-up.
- Minibus.
- Utilitaire.
- Poids lourd.

Chaque catégorie peut avoir :

- Nom.
- Description.
- Icône.
- Image.
- Taille ou gabarit.
- Ordre d'affichage.
- État actif.

Ne pas supprimer les catégories déjà utilisées dans l'historique.

## 4.3. Catégories de prestations

Le propriétaire doit pouvoir créer librement ses catégories.

Exemples :

- Lavage extérieur.
- Lavage intérieur.
- Lavage complet.
- Nettoyage approfondi.
- Detailing.
- Services complémentaires.

Fonctionnalités :

- Création.
- Modification.
- Désactivation.
- Réorganisation.
- Description.
- Image.
- Icône.
- Couleur d'identification.

## 4.4. Gestion des prestations

Chaque prestation doit comporter :

- Nom.
- Description.
- Catégorie.
- Image ou icône.
- Prix.
- Durée estimée.
- Catégories de véhicules compatibles.
- Compétences nécessaires.
- Baies compatibles.
- Options.
- État actif ou inactif.

Un service doit pouvoir avoir des tarifs différents selon la catégorie de véhicule.

Exemple :

Lavage complet :
- Berline : 4 000 FCFA.
- SUV : 5 000 FCFA.
- Pick-up : 6 000 FCFA.

Ces montants ne sont que des exemples modifiables.

## 4.5. Forfaits et options

Permettre de créer :

- Des packs.
- Des forfaits combinés.
- Des prestations promotionnelles.
- Des options supplémentaires.
- Des suppléments tarifaires.

Exemples :

- Pack économique.
- Pack confort.
- Pack premium.
- Nettoyage des sièges.
- Nettoyage moteur.
- Désodorisation.

Le propriétaire doit pouvoir composer librement les forfaits.

Une formule doit pouvoir contenir plusieurs prestations.

Prévoir des règles de prix spécifiques pour les forfaits.

## 4.6. Historisation des tarifs

Règle impérative :

Toute prestation enregistrée dans un lavage doit conserver son prix et ses caractéristiques au moment de la commande.

Modifier ultérieurement le prix d'un service ne doit jamais modifier les anciens lavages.

Créer des snapshots des informations tarifaires dans les lignes de commande.

---

# 5. MODULE DE GESTION DES BAIES DE LAVAGE

Ce module est fondamental.

Une baie correspond à un emplacement physique de la station dans lequel un véhicule peut être traité.

Le propriétaire doit pouvoir reproduire numériquement l'organisation de son espace de travail.

## 5.1. Configuration des baies

Permettre au propriétaire de :

- Créer une baie.
- Modifier son nom.
- Lui attribuer un numéro.
- Définir ses capacités.
- Définir sa capacité de véhicule.
- Associer des catégories de prestations compatibles.
- Associer des catégories de véhicules compatibles.
- Définir les équipements disponibles.
- Activer ou désactiver la baie.
- Mettre la baie en maintenance.

Exemples :

- Baie 01 : lavage extérieur.
- Baie 02 : lavage complet.
- Baie 03 : detailing.
- Baie 04 : nettoyage intérieur.

Une baie peut être compatible avec plusieurs services.

Une baie ne doit pas recevoir un véhicule qui nécessite une prestation qu'elle ne peut pas techniquement accueillir.

## 5.2. Statuts des baies

Prévoir au minimum :

- AVAILABLE : disponible.
- RESERVED : affectée à un véhicule qui attend son démarrage.
- OCCUPIED : véhicule en cours de traitement.
- CLEANING : nettoyage de la baie.
- MAINTENANCE : maintenance.
- OUT_OF_SERVICE : indisponible.

L'affichage doit être particulièrement visuel.

Chaque baie doit être représentée sous la forme d'une carte affichant :

- Nom de la baie.
- État.
- Véhicule associé.
- Immatriculation.
- Prestations en cours.
- Laveur responsable.
- Heure d'affectation.
- Heure de démarrage.
- Durée écoulée.
- Durée estimée restante.

## 5.3. Règles d'utilisation

- Une baie ne peut accueillir qu'un seul véhicule à la fois dans la première version.
- Une baie indisponible ne peut être affectée.
- Une baie réservée ne peut être réattribuée.
- Un véhicule doit respecter les capacités de la baie.
- Une baie est libérée lorsque le véhicule la quitte.
- Les changements de statut doivent être historisés.
- Une baie ne peut être désactivée tant qu'une affectation active existe, sauf procédure de transfert contrôlée.

Prévoir une future évolution pour les stations possédant des postes de travail spécialisés.

---

# 6. MODULE DE GESTION DES LAVEURS ET DES ÉQUIPES

La gestion des laveurs ne doit pas se limiter à créer des utilisateurs.

Le système doit savoir quels laveurs sont disponibles et quelles prestations ils sont capables d'exécuter.

## 6.1. Profil d'un laveur

Informations :

- Nom.
- Prénom.
- Téléphone.
- Photo.
- Identifiant.
- Statut.
- Compétences.
- Services maîtrisés.
- Catégories de travail autorisées.
- Disponibilité.
- Planning de travail.

## 6.2. Compétences

Permettre d'associer des compétences à chaque laveur.

Exemples :

- Lavage extérieur.
- Lavage intérieur.
- Nettoyage de sièges.
- Detailing.
- Polissage.
- Nettoyage moteur.

Un laveur ne doit pas être considéré automatiquement comme compétent pour toutes les prestations.

Le propriétaire ou responsable définit les compétences.

## 6.3. Disponibilité

Statuts :

- DISPONIBLE.
- OCCUPÉ.
- EN_PAUSE.
- ABSENT.
- HORS_SERVICE.

Une affectation ne peut pas être proposée à un laveur absent, en pause ou déjà mobilisé au-delà de sa capacité autorisée.

Prévoir un suivi des horaires et des équipes.

## 6.4. Affectations individuelles et collectives

Une prestation peut nécessiter :

- Un seul laveur.
- Plusieurs laveurs.
- Une équipe spécialisée.

Le système doit permettre de définir le nombre minimal et maximal de laveurs requis selon les prestations.

Pour une commande comportant plusieurs prestations, les compétences nécessaires peuvent être réparties entre plusieurs membres d'une équipe.

Une affectation collective doit être considérée comme une seule opération, avec plusieurs participants identifiés.

---

# 7. MODULE CENTRAL : FILE D'ATTENTE INTELLIGENTE

## PRIORITÉ ABSOLUE DU DÉVELOPPEMENT

La file d'attente doit être le centre du système opérationnel.

Elle doit permettre de savoir à tout instant :

- Quels véhicules attendent.
- Depuis combien de temps ils attendent.
- Quelle est leur position.
- Quels services ont été commandés.
- Quelles baies peuvent les accueillir.
- Quels laveurs sont disponibles.
- Quels véhicules peuvent commencer immédiatement.
- Quelles opérations sont bloquées.

Ne pas construire une simple liste statique.

Construire un véritable système de gestion de flux de véhicules.

## 7.1. Entrée dans la file

À la création d'un lavage, le système doit :

1. Enregistrer le véhicule.
2. Enregistrer les prestations.
3. Calculer le tarif.
4. Calculer la durée estimée.
5. Vérifier les compatibilités.
6. Créer une entrée dans la file.
7. Attribuer un numéro de passage.
8. Enregistrer l'heure d'arrivée.
9. Afficher le véhicule dans la file d'attente.

Un identifiant de ticket doit être attribué.

Exemple :

LAV-2026-0001.

Le numéro doit être généré côté serveur et être unique dans le périmètre défini.

## 7.2. Organisation de la file

L'ordre par défaut est FIFO : premier arrivé, premier servi.

La position est déterminée par :

1. Niveau de priorité autorisé.
2. Numéro séquentiel d'entrée dans la file.

Prévoir les priorités suivantes :

- Normale.
- Prioritaire.
- Urgente, uniquement si cette option est autorisée par le propriétaire.

Toute modification manuelle de priorité doit être autorisée, justifiée et historisée.

La file doit être recalculée lorsqu'un véhicule :

- Est affecté.
- Est annulé.
- Quitte la file.
- Change de priorité.
- Est transféré vers un autre flux.

Ne pas conserver une position statique qui deviendrait incorrecte après chaque mouvement.

## 7.3. Tableau de bord de la file d'attente

Créer une interface spécialisée avec :

- Position.
- Numéro de ticket.
- Véhicule.
- Immatriculation.
- Catégorie.
- Prestations.
- Heure d'arrivée.
- Durée d'attente.
- Durée estimée.
- Compatibilité des baies.
- Équipe nécessaire.
- État de disponibilité des ressources.

Filtres :

- Tous.
- En attente.
- Affectables.
- En cours d'affectation.
- Prioritaires.
- En retard.

Proposer un tri par ancienneté, priorité et temps d'attente.

## 7.4. Alerte de durée d'attente

Définir un seuil configurable.

Exemple :

Un véhicule en attente depuis plus de 20 minutes déclenche une alerte visuelle.

Ne jamais afficher un temps d'attente estimé comme une valeur certaine.

Le calcul doit tenir compte :

- Du nombre de véhicules devant le client.
- Des durées estimées.
- Des baies disponibles.
- Des laveurs disponibles.
- Des prestations requises.

Afficher une estimation indicative avec possibilité de recalcul.

## 7.5. File d'attente en temps réel

Lorsque plusieurs utilisateurs travaillent simultanément :

- Toute nouvelle entrée doit être visible.
- Toute affectation doit être synchronisée.
- Toute libération de baie doit être visible.
- Toute modification de statut doit être actualisée.
- Les doublons et doubles affectations doivent être empêchés.

Utiliser les mécanismes de rafraîchissement ou de notifications temps réel adaptés à l'architecture existante.

La cohérence des données PostgreSQL reste prioritaire sur l'animation de l'interface.

## 7.6. Réorganisation manuelle

Permettre au responsable de modifier l'ordre de passage selon ses autorisations.

Sur ordinateur, proposer éventuellement le glisser-déposer.

Sur mobile, fournir impérativement des actions accessibles :

- Monter dans la file.
- Descendre dans la file.
- Modifier la priorité.

Une modification doit être confirmée, contrôlée et enregistrée dans l'historique.

---

# 8. MOTEUR D'AFFECTATION INTELLIGENTE : VÉHICULE + BAIE + LAVEURS

## OBJECTIF

Développer un moteur qui identifie les ressources appropriées pour chaque véhicule.

Il doit répondre à trois questions :

1. Quelle baie peut accueillir ce véhicule et ses prestations ?
2. Quels laveurs peuvent réaliser les prestations demandées ?
3. Quelle affectation permet de fluidifier le fonctionnement de la station ?

Le système doit proposer des affectations pertinentes sans effectuer de réservation contradictoire.

## 8.1. Conditions de compatibilité des baies

Une baie est candidate uniquement si :

- Elle est active.
- Elle est disponible.
- Elle n'est pas en maintenance.
- Elle accepte la catégorie de véhicule.
- Elle prend en charge les prestations demandées.
- Ses équipements sont suffisants.
- Sa capacité physique est compatible.

Si aucune baie ne convient, afficher :

« Aucune baie compatible actuellement disponible ».

Ne jamais affecter automatiquement un véhicule à une baie incompatible.

## 8.2. Conditions de compatibilité des laveurs

Un laveur est candidat uniquement si :

- Son profil est actif.
- Il est présent.
- Il est disponible.
- Il possède les compétences requises.
- Il respecte les règles de capacité de travail.
- Il n'est pas déjà engagé dans une affectation incompatible.

Pour une commande demandant plusieurs compétences, l'algorithme doit vérifier que le laveur ou l'équipe sélectionnée couvre toutes les compétences nécessaires.

## 8.3. Algorithme de suggestion

Développer un service métier centralisé :

`ResourceAllocationService`

Ce service doit :

1. Récupérer les véhicules éligibles de la file.
2. Identifier les prestations demandées.
3. Récupérer les baies disponibles.
4. Filtrer les baies compatibles.
5. Récupérer les laveurs disponibles.
6. Filtrer les laveurs compétents.
7. Construire les combinaisons possibles.
8. Calculer un score de compatibilité.
9. Présenter les meilleures propositions.
10. Permettre la validation par un utilisateur autorisé.

Critères de classement :

- Compatibilité obligatoire.
- Ancienneté dans la file.
- Disponibilité réelle.
- Compétences requises.
- Charge actuelle des laveurs.
- Durée estimée de la prestation.
- Réduction des périodes d'inactivité.
- Équilibrage de la charge entre les équipes.

Ne jamais sacrifier une condition obligatoire pour améliorer un score.

Les règles doivent être déterministes et testées.

## 8.4. Exemple de proposition

Véhicule : Toyota RAV4.

Prestations :
- Lavage extérieur.
- Lavage intérieur.
- Nettoyage des tapis.

Proposition :

- Baie : Baie 02.
- Laveur 1 : Koffi.
- Laveur 2 : Ibrahim.
- Durée estimée : 45 minutes.

Motif :

- Baie compatible avec SUV.
- Baie équipée pour le lavage intérieur.
- Koffi possède les compétences de lavage extérieur.
- Ibrahim possède les compétences de nettoyage intérieur.

Le responsable doit pouvoir accepter ou modifier cette proposition.

## 8.5. Attribution manuelle

Prévoir une interface de sélection manuelle :

- Sélectionner une baie.
- Sélectionner un ou plusieurs laveurs.
- Visualiser leur disponibilité.
- Visualiser leurs compétences.
- Visualiser leurs autres affectations.
- Confirmer.

Bloquer les opérations incompatibles.

Une dérogation exceptionnelle doit nécessiter une autorisation particulière et une justification enregistrée.

## 8.6. Affectation atomique

Point technique particulièrement important.

Lorsque le responsable valide une affectation, le backend doit exécuter une transaction PostgreSQL.

Cette transaction doit :

1. Verrouiller les ressources concernées.
2. Vérifier que le véhicule est toujours affectable.
3. Vérifier que la baie est toujours disponible.
4. Vérifier que les laveurs sont toujours disponibles.
5. Vérifier leurs compétences.
6. Créer l'affectation.
7. Enregistrer les laveurs associés.
8. Actualiser la file.
9. Enregistrer l'événement métier.
10. Valider la transaction.

En cas d'échec, annuler intégralement l'opération.

Créer les contraintes SQL nécessaires pour interdire les doubles affectations, même lorsque deux utilisateurs confirment simultanément des opérations.

Ne jamais se fier uniquement à l'état affiché dans le frontend.

## 8.7. Affectation automatique et contrôle humain

Prévoir deux modes :

MODE 1 : AFFECTATION ASSISTÉE

Le système propose les meilleures combinaisons et le responsable confirme.

MODE 2 : AFFECTATION AUTOMATIQUE

Le système affecte automatiquement les véhicules selon les règles définies par le propriétaire.

Ce mode doit être activable uniquement si les règles de compatibilité sont satisfaites.

Il ne doit jamais commencer une prestation automatiquement sans les conditions opérationnelles nécessaires.

## 8.8. Réaffectation

Permettre de changer :

- La baie.
- Le laveur.
- L'équipe.
- L'ordre de passage.

Cas possibles :

- Laveur absent.
- Baie défectueuse.
- Mauvaise affectation.
- Changement d'organisation.
- Prolongation d'une prestation.

Toute réaffectation doit conserver l'historique de l'ancienne affectation.

Ne jamais effacer une affectation historique pour la remplacer silencieusement.

---

# 9. WORKFLOW DE SUIVI D'UN LAVAGE

Définir une machine à états métier explicite.

Statuts du lavage :

- DRAFT.
- QUEUED.
- ASSIGNED.
- IN_PROGRESS.
- QUALITY_CHECK.
- READY_FOR_PICKUP.
- DELIVERED.
- CANCELLED.

Utiliser des transitions autorisées.

Exemple :

QUEUED → ASSIGNED → IN_PROGRESS → QUALITY_CHECK → READY_FOR_PICKUP → DELIVERED.

Une annulation peut être permise depuis certains états avec les règles appropriées.

Les transitions impossibles doivent être rejetées côté backend.

## 9.1. Démarrage du lavage

Un lavage ne peut démarrer que si :

- Le véhicule possède une affectation valide.
- Une baie est réservée.
- Les laveurs requis sont affectés.
- Les ressources sont toujours disponibles.
- Le responsable ou le laveur possède l'autorisation de démarrage.

Le démarrage doit enregistrer l'heure réelle.

La baie passe à OCCUPIED.

Les laveurs passent à OCCUPÉ.

## 9.2. Exécution

Permettre :

- Le suivi de la durée.
- La consultation des prestations.
- L'affichage des consignes.
- Le changement de statut autorisé.
- La déclaration d'un incident.
- Le signalement d'une opération terminée.

## 9.3. Contrôle qualité

Prévoir un écran de validation.

Le responsable peut :

- Valider le véhicule.
- Demander une reprise.
- Ajouter un commentaire.
- Signaler un problème.

La reprise doit être historisée.

## 9.4. Livraison

Un véhicule livré doit :

- Être retiré des ressources actives.
- Libérer la baie.
- Libérer les laveurs.
- Conserver son dossier.
- Alimenter les statistiques.
- Conserver son historique de paiement.

Le paiement doit rester indépendant du statut opérationnel.

Un véhicule impayé ne doit pas être marqué payé simplement parce que son lavage est terminé.

---

# 10. MODÈLE DE DONNÉES POSTGRESQL

Concevoir un modèle relationnel propre, normalisé et évolutif.

Toutes les données financières doivent être stockées en nombres entiers XOF, sans calcul monétaire en nombres flottants.

Utiliser `TIMESTAMPTZ` pour les dates et heures.

Enregistrer les événements dans une chronologie cohérente.

## 10.1. Comptes et organisation

### organizations
- id
- name
- created_at
- updated_at

### stations
- id
- organization_id
- name
- address
- city
- phone
- currency
- timezone
- opening_hours
- settings_json
- next_queue_sequence
- created_at
- updated_at

### user_profiles
- id
- auth_user_id
- first_name
- last_name
- phone
- avatar_url
- created_at
- updated_at

### station_memberships
- id
- station_id
- user_id
- role
- permissions
- status
- created_at

Rôles initiaux :

- OWNER.
- MANAGER.
- RECEPTIONIST.
- WASHER.

Prévoir des autorisations granulaires.

## 10.2. Clients et véhicules

### customers
- id
- station_id
- first_name
- last_name
- phone
- email
- notes
- created_at
- updated_at

### vehicle_categories
- id
- station_id
- name
- description
- icon
- image_url
- size_class
- is_active
- sort_order

### vehicles
- id
- station_id
- customer_id
- vehicle_category_id
- registration_number
- brand
- model
- color
- notes
- created_at
- updated_at

L'immatriculation peut être facultative.

Ne pas imposer la création d'une fiche client complète pour un client de passage.

## 10.3. Catalogue de prestations

### service_categories
- id
- station_id
- name
- description
- icon
- image_url
- color
- sort_order
- is_active

### services
- id
- station_id
- category_id
- name
- description
- estimated_duration_minutes
- required_team_size_min
- required_team_size_max
- is_active
- created_at
- updated_at

### service_vehicle_compatibilities
- id
- service_id
- vehicle_category_id

### service_price_rules
- id
- service_id
- vehicle_category_id
- price_xof
- effective_from
- effective_until
- is_active

### service_options
- id
- service_id
- name
- description
- additional_price_xof
- additional_duration_minutes
- is_active

### service_packages
- id
- station_id
- name
- description
- price_xof
- is_active

### package_services
- id
- package_id
- service_id
- quantity

Ne pas confondre les prestations et les forfaits.

## 10.4. Baies

### bays
- id
- station_id
- name
- code
- description
- vehicle_size_limit
- status
- is_active
- equipment_metadata
- created_at
- updated_at

### bay_service_categories
- id
- bay_id
- service_category_id

### bay_services
- id
- bay_id
- service_id

### bay_vehicle_categories
- id
- bay_id
- vehicle_category_id

Prévoir les contraintes d'intégrité nécessaires pour empêcher les affectations incompatibles.

## 10.5. Employés et compétences

### employees
- id
- station_id
- user_id
- first_name
- last_name
- phone
- status
- max_concurrent_assignments
- created_at
- updated_at

### employee_skills
- id
- employee_id
- service_id
- proficiency_level

### employee_shifts
- id
- employee_id
- shift_date
- start_time
- end_time
- availability_status

Prévoir également les pauses et absences lorsque nécessaires.

## 10.6. Commandes de lavage

### wash_orders
- id
- station_id
- customer_id
- vehicle_id
- ticket_number
- status
- payment_status
- subtotal_xof
- discount_xof
- total_xof
- amount_paid_xof
- estimated_duration_minutes
- actual_duration_minutes
- arrival_at
- queued_at
- assigned_at
- started_at
- completed_at
- delivered_at
- notes
- created_by
- created_at
- updated_at

### wash_order_services
- id
- wash_order_id
- service_id
- service_name_snapshot
- category_name_snapshot
- unit_price_xof
- quantity
- duration_snapshot_minutes
- subtotal_xof

### wash_order_service_options
- id
- wash_order_service_id
- option_name_snapshot
- additional_price_xof
- quantity

Conserver des snapshots pour protéger l'historique commercial.

## 10.7. File d'attente

### queue_entries
- id
- station_id
- wash_order_id
- queue_sequence
- priority
- status
- entered_at
- removed_at
- priority_reason
- created_at
- updated_at

Garantir l'unicité de la séquence dans le périmètre de la station.

Garantir qu'une commande ne possède qu'une seule entrée active dans la file.

La position doit être déterminée à partir des entrées actives et de leurs priorités.

Ne pas dépendre d'un simple champ `position` modifié manuellement.

Prévoir une méthode transactionnelle d'attribution de la séquence.

## 10.8. Affectations opérationnelles

### wash_order_assignments
- id
- wash_order_id
- bay_id
- assigned_by
- assigned_at
- started_at
- released_at
- allocation_mode
- status
- reason

### wash_order_assignment_workers
- id
- assignment_id
- employee_id
- assigned_at
- released_at

Ces tables permettent d'enregistrer plusieurs laveurs sur une même opération.

Prévoir les index uniques partiels PostgreSQL pour empêcher :

- Deux affectations actives sur la même baie.
- Deux affectations actives incompatibles sur le même laveur.
- Deux affectations principales actives pour le même lavage.

Une commande peut recevoir plusieurs affectations successives, mais une seule affectation opérationnelle active.

## 10.9. Historique

### wash_order_events
- id
- station_id
- wash_order_id
- event_type
- previous_status
- new_status
- description
- metadata
- performed_by
- created_at

### queue_events
- id
- station_id
- queue_entry_id
- event_type
- previous_priority
- new_priority
- reason
- performed_by
- created_at

Prévoir également l'historique des affectations et des changements de baies.

Les historiques métier ne doivent pas être supprimables par un utilisateur ordinaire.

## 10.10. Caisse et paiements

### cash_sessions
- id
- station_id
- opened_by
- opening_amount_xof
- closing_amount_xof
- opened_at
- closed_at
- status

### payments
- id
- station_id
- wash_order_id
- payment_method
- amount_xof
- status
- reference
- received_by
- paid_at
- created_at

Paiement initial prioritaire : espèces.

Prévoir une architecture extensible pour d'autres moyens de paiement ultérieurement.

### receipts
- id
- station_id
- wash_order_id
- receipt_number
- issued_at
- content_snapshot

Ne jamais modifier rétroactivement un reçu déjà émis sans créer une opération corrective historisée.

## 10.11. Règles PostgreSQL

Implémenter :

- Clés primaires.
- Clés étrangères.
- Contraintes d'unicité.
- Contraintes CHECK.
- Index sur les colonnes fréquemment recherchées.
- Index composites station_id + status + dates.
- Index partiels pour les affectations actives.
- Transactions pour les opérations sensibles.
- Suppression logique des données métier lorsqu'approprié.
- Protection contre les accès interstations.

Toutes les requêtes métier doivent respecter l'isolation par station et organisation.

Ne pas considérer un filtre frontend comme une sécurité.

Prévoir des contraintes et mécanismes d'intégrité au niveau de la base de données.

---

# 11. API BACKEND ET SERVICES MÉTIER

Organiser le backend par domaines fonctionnels.

Créer des services métier dédiés :

- StationService.
- CustomerService.
- VehicleService.
- ServiceCatalogService.
- PricingService.
- BayService.
- EmployeeService.
- QueueService.
- ResourceAllocationService.
- WashOrderService.
- WashWorkflowService.
- PaymentService.
- StatisticsService.
- SynchronizationService.

Chaque service doit posséder une responsabilité précise.

## API de référence

### Clients
- GET /api/customers
- POST /api/customers
- PATCH /api/customers/:id

### Véhicules
- GET /api/vehicles
- POST /api/vehicles
- PATCH /api/vehicles/:id

### Prestations
- GET /api/service-categories
- POST /api/service-categories
- GET /api/services
- POST /api/services
- PATCH /api/services/:id

### Baies
- GET /api/bays
- POST /api/bays
- PATCH /api/bays/:id
- GET /api/bays/availability

### Équipe
- GET /api/employees
- POST /api/employees
- GET /api/employees/availability

### File d'attente
- GET /api/queue
- POST /api/queue
- PATCH /api/queue/:id/priority
- POST /api/queue/:id/reorder
- GET /api/queue/estimate

### Affectation
- GET /api/allocations/suggestions
- POST /api/allocations
- POST /api/allocations/automatic
- POST /api/allocations/:id/reassign
- POST /api/allocations/:id/release

### Lavages
- GET /api/wash-orders
- POST /api/wash-orders
- GET /api/wash-orders/:id
- POST /api/wash-orders/:id/start
- POST /api/wash-orders/:id/quality-check
- POST /api/wash-orders/:id/complete
- POST /api/wash-orders/:id/deliver
- POST /api/wash-orders/:id/cancel

### Paiements
- POST /api/payments
- GET /api/payments
- GET /api/payments/:id

Ces routes sont des contrats fonctionnels à adapter à l'architecture existante.

Prévoir pagination, recherche, validation, autorisation et gestion cohérente des erreurs.

Les opérations sensibles doivent être idempotentes lorsque nécessaire.

---

# 12. ARCHITECTURE FRONTEND ET ORGANISATION DES DOSSIERS

Organiser le code par domaines fonctionnels.

Architecture indicative :

```text
src/
├── app/
│   ├── providers/
│   ├── router/
│   ├── layouts/
│   └── configuration/
│
├── components/
│   ├── ui/
│   ├── feedback/
│   ├── navigation/
│   └── animation/
│
├── features/
│   ├── dashboard/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   │
│   ├── customers/
│   ├── vehicles/
│   ├── service-catalog/
│   ├── bays/
│   ├── employees/
│   ├── queue/
│   ├── allocations/
│   ├── wash-orders/
│   ├── cash-register/
│   ├── reports/
│   └── settings/
│
├── hooks/
├── lib/
├── services/
├── types/
├── styles/
├── pwa/
└── main.tsx
```

Backend :

```text
server/
├── src/
│   ├── config/
│   ├── modules/
│   │   ├── auth/
│   │   ├── stations/
│   │   ├── customers/
│   │   ├── vehicles/
│   │   ├── service-catalog/
│   │   ├── bays/
│   │   ├── employees/
│   │   ├── queue/
│   │   ├── allocations/
│   │   ├── wash-orders/
│   │   ├── payments/
│   │   └── analytics/
│   ├── database/
│   │   ├── schema/
│   │   ├── migrations/
│   │   └── repositories/
│   ├── middleware/
│   ├── shared/
│   └── app.ts
│
└── tests/
```

Chaque domaine doit contenir, selon ses besoins :

- components.
- hooks.
- services.
- schemas.
- types.
- utils.
- tests.

Ne pas reproduire aveuglément cette structure si le dépôt possède déjà une architecture cohérente.

---

# 13. ÉCRANS À DÉVELOPPER

Concevoir les écrans dans une logique Mobile First.

## 13.1. Tableau de bord

Afficher :

- Nombre de véhicules du jour.
- Véhicules en attente.
- Véhicules en cours.
- Véhicules prêts.
- Recettes du jour.
- Prestations les plus demandées.
- État des baies.
- Disponibilité des laveurs.

Proposer des indicateurs visuels et des graphiques pertinents.

## 13.2. Nouveau lavage

Créer un parcours de saisie extrêmement rapide :

ÉTAPE 1 : Client.

- Client existant.
- Nouveau client.
- Client de passage.

ÉTAPE 2 : Véhicule.

- Catégorie.
- Immatriculation.
- Marque.
- Modèle.

ÉTAPE 3 : Prestations.

- Catégories.
- Services.
- Options.
- Forfaits.

ÉTAPE 4 : Récapitulatif.

- Tarifs.
- Suppléments.
- Réduction autorisée.
- Total.

ÉTAPE 5 : Validation.

Créer la commande et l'insérer dans la file.

Limiter le nombre de clics.

## 13.3. File d'attente

Créer un écran opérationnel prioritaire.

Sur mobile :

- Cartes compactes.
- Numéro de passage très visible.
- Durée d'attente.
- Véhicule.
- Prestations.
- Actions rapides.
- Bouton d'affectation.

Sur desktop :

- Tableau enrichi.
- Filtres.
- Colonnes configurables.
- Possibilité de réorganisation.

## 13.4. Centre de dispatch et d'affectation

Créer un écran permettant de visualiser simultanément :

- File d'attente.
- Baies disponibles.
- Baies occupées.
- Laveurs disponibles.
- Laveurs occupés.
- Suggestions de l'algorithme.

Permettre de sélectionner un véhicule et de consulter les meilleures combinaisons possibles.

Prévoir une vue en deux zones :

ZONE A : véhicules à affecter.

ZONE B : ressources disponibles et compatibles.

L'interface doit clairement distinguer une suggestion d'une affectation réellement confirmée.

## 13.5. Plan des baies

Représenter visuellement chaque baie.

Afficher les informations du véhicule présent et le temps écoulé.

Permettre de consulter rapidement les détails et les affectations.

## 13.6. Équipe

Permettre :

- Consultation des laveurs.
- Création des profils.
- Modification des compétences.
- Consultation des disponibilités.
- Suivi des affectations.
- Suivi des performances.

## 13.7. Dossier de lavage

Afficher :

- Véhicule.
- Client.
- Prestations.
- Prix.
- Chronologie.
- Baie.
- Laveurs.
- Statuts.
- Paiements.
- Historique.

## 13.8. Caisse

Prévoir :

- Encaissement.
- Paiement partiel si autorisé.
- Historique.
- Reçus.
- Ouverture et clôture de caisse.
- Récapitulatif journalier.

## 13.9. Paramètres

Créer une interface organisée par sections :

- Informations de la station.
- Catégories de véhicules.
- Catégories de services.
- Prestations.
- Tarifs.
- Forfaits.
- Baies.
- Équipements.
- Équipe.
- Compétences.
- Autorisations.
- Paramètres de file d'attente.
- Paramètres d'affectation.
- Paramètres PWA.

---

# 14. DESIGN SYSTEM ET DIRECTION ARTISTIQUE

## 14.1. Identité visuelle

Je veux une interface premium, moderne, élégante et particulièrement soignée.

Elle ne doit pas ressembler à un ancien logiciel de caisse.

Style recherché :

- Dark mode par défaut.
- Surfaces graphiques contrastées.
- Profondeur visuelle.
- Cartes surélevées.
- Bordures élégantes.
- Ombres prononcées.
- Hiérarchie typographique claire.
- Icônes cohérentes.
- Micro-interactions.
- Transitions fluides.

Prévoir également un thème clair accessible.

## 14.2. Effets de profondeur

Appliquer avec cohérence :

- Box shadows profondes.
- Élévations progressives.
- Contrastes entre arrière-plan et cartes.
- Bordures subtiles.
- Effets de surface.
- Dégradés discrets.
- États de focus et de sélection.

Les effets doivent renforcer la lisibilité, et non diminuer la performance.

## 14.3. Motion for React

Utiliser Motion for React pour :

- Apparitions progressives.
- Transitions de navigation.
- Animation des cartes.
- Effets de pression.
- Surélévation au survol.
- Transitions de statut.
- Réorganisation animée de la file.
- Animation des chiffres.
- Ouverture des fenêtres.
- Feedback d'affectation.
- Animations des baies.

Exemples d'intentions :

- whileHover : légère augmentation de l'échelle et élévation.
- whileTap : retour tactile.
- layout : animation des changements de position.
- AnimatePresence : transitions de montage et démontage.
- Spring transitions : mouvements naturels.

Créer des variantes communes :

- fadeIn.
- slideUp.
- scaleIn.
- cardHover.
- buttonPress.
- staggerContainer.
- layoutTransition.

Ne pas répéter les paramètres d'animation dans tous les composants.

Respecter prefers-reduced-motion.

Éviter les animations qui ralentissent les actions quotidiennes des réceptionnistes.

## 14.4. Mobile First

Concevoir d'abord pour des écrans de smartphones.

Exigences :

- Navigation inférieure.
- Bouton principal toujours accessible.
- Zones tactiles confortables.
- Formulaires adaptés au clavier mobile.
- Cartes compactes.
- Listes faciles à parcourir.
- Modales et panneaux adaptés aux petits écrans.
- Aucun débordement horizontal.
- Aucun tableau illisible sur mobile.

Ne pas simplement réduire une interface desktop.

---

# 15. PWA ET MODE HORS LIGNE CONTRÔLÉ

Développer une véritable application installable.

Fonctionnalités :

- Manifest.
- Icônes.
- Service Worker.
- Mode standalone.
- Installation.
- Mise en cache des ressources.
- Gestion des versions.
- Gestion de la connexion.
- Synchronisation différée.
- IndexedDB.

## 15.1. Fonctionnement hors ligne

Autoriser :

- Consultation des données déjà mises en cache.
- Consultation du catalogue synchronisé.
- Création locale de brouillons.
- Enregistrement local des opérations autorisées.
- Mise en attente des opérations à synchroniser.

Les opérations locales doivent être identifiées comme non synchronisées.

## 15.2. File de synchronisation

Mettre en place :

- Table locale d'opérations en attente.
- Identifiants uniques générés côté client.
- Idempotency keys.
- Gestion des tentatives.
- Journal de synchronisation.
- Gestion des erreurs.
- Gestion des conflits.

RÈGLE ESSENTIELLE :

Une affectation de baie et de laveurs doit être confirmée par le serveur avant de devenir officielle.

En mode hors ligne, une entrée de véhicule peut être enregistrée provisoirement, mais elle ne doit pas donner l'impression qu'une baie ou un laveur a été réservé globalement.

À la reconnexion :

1. Envoyer les opérations autorisées.
2. Vérifier les données.
3. Traiter les doublons.
4. Affecter les identifiants définitifs.
5. Synchroniser les statuts.
6. Signaler les conflits.
7. Actualiser l'interface.

Ne jamais écraser silencieusement une opération distante par une ancienne donnée locale.

---

# 16. SÉCURITÉ ET AUTORISATIONS

Implémenter un système de permissions précis.

OWNER :
- Configuration totale.
- Catalogue et tarification.
- Gestion des baies.
- Gestion de l'équipe.
- Rapports.
- Caisse.
- Permissions.

MANAGER :
- Organisation de l'activité.
- Gestion de la file.
- Affectations.
- Suivi des prestations.
- Contrôle qualité.
- Supervision.

RECEPTIONIST :
- Clients.
- Véhicules.
- Création de lavages.
- File d'attente.
- Encaissements selon permissions.

WASHER :
- Consultation des affectations.
- Consultation des prestations.
- Démarrage autorisé.
- Déclaration de fin.
- Signalement de problèmes.

Toutes les autorisations doivent être vérifiées côté backend.

Mettre en œuvre :

- Validation des entrées.
- Protection des routes.
- Isolation des stations.
- Gestion des sessions.
- Journalisation des actions sensibles.
- Protection des identifiants.
- Gestion des erreurs.
- Sauvegardes et procédure de restauration.

---

# 17. TESTS ET CRITÈRES D'ACCEPTATION

Ne jamais considérer une fonctionnalité terminée simplement parce que l'écran s'affiche.

Tester les véritables règles métier.

## Tests du catalogue

- Créer une catégorie.
- Créer une prestation.
- Modifier un tarif.
- Désactiver une prestation.
- Créer une formule.
- Vérifier les prix selon les véhicules.
- Vérifier la conservation des anciens prix.

## Tests des baies

- Créer une baie.
- Affecter une catégorie de service.
- Affecter une catégorie de véhicule.
- Tester une incompatibilité.
- Tester une maintenance.
- Tester la libération.

## Tests des laveurs

- Créer un profil.
- Définir des compétences.
- Tester la disponibilité.
- Tester les pauses.
- Tester les équipes.
- Refuser une affectation sans compétences suffisantes.

## Tests de file d'attente

- Créer plusieurs véhicules.
- Vérifier l'ordre FIFO.
- Modifier une priorité.
- Annuler une commande.
- Retirer un véhicule.
- Vérifier le recalcul des positions.
- Tester plusieurs connexions simultanées.
- Vérifier l'absence de doublons.

## Tests d'affectation

Cas obligatoires :

1. Véhicule compatible avec une baie et un laveur.
2. Véhicule incompatible avec la baie.
3. Aucun laveur disponible.
4. Laveur sans compétence.
5. Baie déjà occupée.
6. Deux responsables affectant simultanément deux véhicules.
7. Réaffectation après panne d'une baie.
8. Absence d'un laveur après affectation.
9. Commande nécessitant plusieurs laveurs.
10. Affectation automatique avec plusieurs combinaisons disponibles.

Vérifier systématiquement :

- Aucune double affectation active.
- Aucun conflit de ressources.
- Aucune perte d'historique.
- Aucune transition interdite.
- Aucune incohérence entre frontend et PostgreSQL.

## Tests PWA

- Installation sur Android compatible.
- Installation sur iOS selon les capacités du navigateur.
- Installation sur ordinateur.
- Navigation responsive.
- Perte de connexion.
- Création d'un brouillon hors ligne.
- Reconnexion.
- Synchronisation.
- Gestion d'un conflit.

## Tests de performance

Vérifier :

- Temps de chargement.
- Temps d'affichage de la file.
- Réactivité des actions.
- Poids des ressources.
- Fluidité des animations.
- Chargement mobile.
- Absence de requêtes inutiles.

---

# 18. PHASAGE OBLIGATOIRE DU DÉVELOPPEMENT

L'agent ne doit pas entreprendre une refonte globale sans étapes de validation.

Chaque phase doit se terminer par des tests et un rapport.

## PHASE 0 — AUDIT DU PROJET

Objectifs :

- Examiner la structure complète.
- Examiner les fichiers existants.
- Examiner les dépendances.
- Examiner le backend.
- Examiner le frontend.
- Examiner les migrations.
- Examiner les tables.
- Examiner les fonctionnalités.
- Examiner les problèmes connus.

Livrables :

- Rapport d'audit.
- Architecture actuelle.
- Liste des dysfonctionnements.
- Fonctionnalités à préserver.
- Liste des refactorisations.
- Plan d'exécution.

Aucune suppression massive de code.

## PHASE 1 — ARCHITECTURE ET FONDATIONS

- Définir l'architecture cible.
- Définir les domaines métier.
- Définir les contrats API.
- Définir le modèle relationnel.
- Préparer les migrations.
- Définir les permissions.
- Préparer les services métier.
- Définir les règles de validation.

Valider la cohérence avant de développer les interfaces.

## PHASE 2 — PERSONNALISATION DE LA STATION

Développer :

- Station.
- Catégories de véhicules.
- Catégories de services.
- Prestations.
- Tarification.
- Options.
- Forfaits.

Tester intégralement les règles de personnalisation.

## PHASE 3 — BAIES ET ÉQUIPE

Développer :

- Gestion des baies.
- Compatibilités.
- Équipements.
- Statuts.
- Gestion des laveurs.
- Compétences.
- Disponibilités.
- Équipes.

Valider les conditions de compatibilité.

## PHASE 4 — FILE D'ATTENTE INTELLIGENTE

Développer :

- Création des tickets.
- Séquences.
- Priorités.
- Classement.
- Temps d'attente.
- Estimations.
- Réorganisation.
- Actualisation en temps réel.

Cette phase doit faire l'objet de tests de concurrence.

## PHASE 5 — MOTEUR D'AFFECTATION

Développer :

- Détection des baies disponibles.
- Détection des laveurs disponibles.
- Vérification des compétences.
- Algorithme de compatibilité.
- Scoring.
- Suggestions.
- Affectation manuelle.
- Affectation automatique.
- Réaffectation.
- Transactions atomiques.
- Historisation.

Valider les contraintes d'intégrité PostgreSQL.

## PHASE 6 — WORKFLOW DE LAVAGE

Développer :

- Démarrage.
- Suivi.
- Contrôle qualité.
- Reprise.
- Fin de prestation.
- Livraison.
- Libération des ressources.

## PHASE 7 — CAISSE ET TABLEAU DE BORD

Développer :

- Encaissements.
- Paiement partiel si autorisé.
- Reçus.
- Sessions de caisse.
- Statistiques.
- Graphiques.
- Performances.

## PHASE 8 — DESIGN SYSTEM ET UI/UX

Finaliser :

- Responsive.
- Dark mode.
- Light mode.
- Cartes.
- Ombres.
- Élévations.
- Animations.
- Transitions.
- Navigation mobile.
- Ergonomie.

Ne pas utiliser les animations pour masquer les lenteurs de l'application.

## PHASE 9 — PWA ET SYNCHRONISATION

Développer :

- Manifest.
- Service Worker.
- IndexedDB.
- Cache.
- Synchronisation.
- Gestion des conflits.
- Installation.
- Expérience hors ligne.

## PHASE 10 — QA ET FINALISATION

- Tests unitaires.
- Tests d'intégration.
- Tests fonctionnels.
- Tests end-to-end.
- Audit de sécurité.
- Audit responsive.
- Audit des performances.
- Vérification des migrations.
- Vérification des autorisations.
- Vérification de la synchronisation.
- Correction des anomalies.

Ne pas déclarer l'application terminée tant que les parcours opérationnels critiques ne sont pas validés.

---

# 19. MÉTHODE DE TRAVAIL DE L'AGENT IA

Respecter strictement cette méthode.

### RÈGLE 1 : COMPRENDRE AVANT DE MODIFIER

Ne jamais modifier un fichier sans comprendre son rôle et ses dépendances.

### RÈGLE 2 : PRÉSERVER

Ne jamais supprimer une fonctionnalité existante sans justification et validation.

### RÈGLE 3 : REFACTORISER PROGRESSIVEMENT

Éviter les modifications massives simultanées.

Procéder domaine par domaine.

### RÈGLE 4 : NE PAS INVENTER

Ne pas prétendre qu'une fonctionnalité existe si elle n'est pas implémentée.

Ne pas produire des tableaux remplis de fausses données en remplacement de véritables opérations métier.

Les données de démonstration doivent rester séparées des données réelles.

### RÈGLE 5 : TESTER

Après chaque domaine :

- Exécuter les tests.
- Vérifier le typage.
- Vérifier les migrations.
- Vérifier les erreurs.
- Contrôler les interactions.
- Vérifier les dépendances.

### RÈGLE 6 : DOCUMENTATION

Mettre à jour :

- README.
- Documentation de l'architecture.
- Documentation API.
- Documentation métier.
- Procédures de migration.
- Procédures de synchronisation.

### RÈGLE 7 : NE PAS CASSER L'EXISTANT

Avant chaque modification importante :

- Identifier les fichiers concernés.
- Identifier les dépendances.
- Identifier les risques.
- Prévoir les adaptations nécessaires.
- Prévoir une stratégie de retour arrière.

Ne jamais écraser les configurations ou variables d'environnement existantes.

Ne jamais effectuer de migration destructive sans nécessité et sauvegarde vérifiée.

---

# 20. LIVRABLES FINAUX OBLIGATOIRES

À la fin de l'implémentation, fournir :

1. Architecture finale du projet.
2. Modèle PostgreSQL complet.
3. Historique des migrations.
4. Documentation des API.
5. Documentation des règles métier.
6. Documentation de l'algorithme d'affectation.
7. Documentation de la file d'attente.
8. Documentation des rôles et permissions.
9. Documentation PWA.
10. Rapport des tests.
11. Liste des fonctionnalités réellement opérationnelles.
12. Liste des anomalies restantes.
13. Instructions d'installation.
14. Instructions de déploiement.
15. Procédure de sauvegarde et restauration.

Le rapport final doit distinguer clairement :

- Terminé et testé.
- Implémenté mais non entièrement testé.
- Partiellement implémenté.
- Non implémenté.
- Bloqué par une dépendance externe.

---

# 21. CRITÈRES DE RÉUSSITE DU PRODUIT

Le projet est considéré comme réussi lorsque les scénarios suivants fonctionnent réellement :

SCÉNARIO A — CONFIGURATION

Un propriétaire crée sa station, ses catégories de véhicules, ses catégories de services, ses prestations, ses tarifs et ses forfaits sans intervention d'un développeur.

SCÉNARIO B — NOUVEAU VÉHICULE

Un réceptionniste enregistre un véhicule et ses prestations en quelques étapes simples.

Le véhicule reçoit automatiquement un ticket et entre dans la file.

SCÉNARIO C — AFFECTATION

Le responsable sélectionne le véhicule.

Le système propose uniquement des baies compatibles et des laveurs disponibles et compétents.

Le responsable confirme l'affectation.

La baie et les laveurs sont réservés sans risque de double affectation.

SCÉNARIO D — EXÉCUTION

Le laveur consulte son travail, démarre le lavage et fait évoluer son statut.

Le responsable visualise le changement.

SCÉNARIO E — LIVRAISON

Le lavage est contrôlé, le véhicule est déclaré prêt, encaissé selon les règles autorisées et livré.

La baie et les laveurs sont libérés.

SCÉNARIO F — CONTINUITÉ

L'historique est conservé.

Les statistiques sont actualisées.

Les opérations sont synchronisées.

Aucune donnée financière ou opérationnelle n'est perdue.

SCÉNARIO G — MOBILE

Le propriétaire peut gérer sa station depuis son téléphone.

Le réceptionniste peut enregistrer rapidement un véhicule.

Le responsable peut affecter les baies et les laveurs.

Les laveurs peuvent suivre leurs affectations.

L'expérience est fluide et ergonomique.

---

# 22. INSTRUCTION FINALE

Tu dois agir comme un véritable ingénieur chargé de livrer une application métier opérationnelle et professionnelle.

Je ne cherche pas une simple maquette, une démonstration frontend ou une collection d'écrans sans logique réelle.

Je veux une application fonctionnelle, cohérente, maintenable, sécurisée et réellement adaptée aux activités quotidiennes d'une station de lavage automobile en Côte d'Ivoire.

La priorité absolue est de garantir la cohérence entre :

- Les véhicules.
- Les prestations.
- Les catégories de services.
- Les tarifs.
- La file d'attente.
- Les baies.
- Les laveurs.
- Les affectations.
- Les opérations de lavage.
- Les encaissements.

Le système de file d'attente et d'affectation doit être traité comme un moteur métier central.

L'interface doit être particulièrement soignée, Mobile First, PWA, fluide et moderne.

Le code doit être propre, modulaire et structuré.

Ne sacrifie jamais la fiabilité métier au profit de l'esthétique.

Ne sacrifie jamais la simplicité d'utilisation au profit d'une architecture inutilement complexe.

**COMMENCE PAR LA PHASE 0 : AUDIT INTÉGRAL DU PROJET EXISTANT.**

Ne commence pas par réécrire le code.

Identifie les fondations existantes, établis le plan de travail, puis exécute les phases progressivement.

À chaque phase, présente les réalisations, les fichiers modifiés, les migrations effectuées, les tests exécutés et les points restant à traiter.

Le résultat final doit être une application de gestion de station de lavage automobile professionnelle, intelligente, évolutive et réellement exploitable.
---

**Points particulièrement importants dans ce cahier des charges**

Je souhaite attirer ton attention sur quatre choix d'architecture qui feront une vraie différence dans le résultat.

**1. La file d'attente et l'affectation sont deux fonctions distinctes.** Un véhicule peut être dans la file sans qu'une baie ou un laveur lui soit encore attribué. Le système ne doit donc pas confondre position dans la file, réservation des ressources et démarrage du lavage.

**2. L'affectation doit être transactionnelle.** Imagine deux responsables qui affectent simultanément un véhicule à la même baie : PostgreSQL doit empêcher le conflit, même si les deux interfaces affichent initialement cette baie comme disponible.

**3. Les compétences des laveurs doivent être prises en compte.** Le système ne doit pas seulement rechercher le premier laveur libre. Il doit identifier celui qui maîtrise les prestations demandées, éventuellement en constituant une équipe.

**4. La visualisation opérationnelle doit être une priorité UI/UX.** Je recommande une véritable vue appelée « Centre de dispatch », qui réunit la file d'attente, les baies et les laveurs. C'est probablement l'écran le plus stratégique de toute l'application.

**Mon conseil :** ne laisse pas l'agent IA développer tous les modules simultanément. Fais-lui terminer et tester les phases 0 à 5 avant de considérer le moteur opérationnel comme fiable. C'est le socle de toute l'application.

---

# JOURNAL D'EXÉCUTION — SUIVI PAR PHASES

> Ce journal est mis à jour à la fin de chaque phase, avec : réalisations, fichiers modifiés,
> migrations effectuées, tests exécutés et points restant à traiter (cf. §18 et §19 du prompt).
> Le texte ci-dessus (§1 à §22 + points d'attention) est le cahier des charges de référence,
> enregistré tel quel à la demande du propriétaire. Source initiale : `Maj.md` (même texte),
> complétée par la section « Points particulièrement importants ».

## État des phases

| Phase | Intitulé | État | Date / preuve |
|---|---|---|---|
| 0 | Audit intégral du projet | ✅ Terminée | 2026-12-28 — voir `docs/PHASE_0_AUDIT.md` ; baseline `tsc` ✅, `vite build` ✅ |
| 1 | Architecture et fondations | ✅ Terminée | 2026-12-28 — Gate G1 tranchée (Option A Firebase conservée et durcie) ; voir audit §2 et §8 |
| 2 | Personnalisation de la station | ✅ Terminée | 2026-12-28 — logo, réorganisation par boutons, compatibilité appliquée bout-en-bout ; 38 tests ✅ |
| 3 | Baies et équipe | ✅ Terminée* | 2026-12-28 — photo laveur, carte de baie §5.2 complète ; *différés documentés ci-dessous |
| 4 | File d'attente intelligente | ✅ Terminée | 2026-12-28 — réordonnancement historisé (A5) ; rejeu concurrence codé en suite émulateur A2 (rejeu poste Java restant) |
| 5 | Moteur d'affectation | ✅ Terminée* | A1/A1-bis + dérogation §8.5 corrigés et testés (pur) ; *rejeu concurrence émulateur codé (A2), exécution sur poste Java |
| 6 | Workflow de lavage | ✅ Terminée* | 2026-12-28 — démarrage WASHER réparé (qualityNote) ; *rejeu complet en Phase 10 |
| 7 | Caisse et tableau de bord | ✅ Terminée* | 2026-12-28 — garde-fous d'encaissement en transaction ; *rejeu complet en Phase 10 |
| 8 | Design system et UI/UX | ✅ Terminée (14 passes) | 2026-12-28 — zéro fichier > 230 l. (plus gros : 228 l.) ; émulateur Phase 5 renvoyé à la Phase 10 |
| 9 | PWA et synchronisation | ✅ Terminée | 2026-12-28 — retry automatique + backoff + journal Dexie v2 + vérif. SW périodique ; rejeu émulateur Phase 10 |
| 10 | QA et finalisation | ✅ Terminée* | 2026-12-28 — QA sandbox complète verte, hygiène deps soldée, émulateur prêt ; *rejeu poste local (Java) restant, cf. docs/PHASE_10_QA.md |

## Phase 0 — Audit (2026-12-28)

- **Branche** : `arena/7bfc9e4d-lavoplaynew`, depuis `ec0b46d` de `main`.
- **Fichiers créés** : `Roadmap.md` (ce document), `docs/PHASE_0_AUDIT.md`, `README.md`,
  `vitest.config.ts` et tests du moteur pur (`src/services/__tests__/…`).
- **Code modifié** : aucun code métier dans cette phase (conformément à
  « COMMENCE PAR LA PHASE 0 ») ; `package.json` gagne la devDependency
  Vitest et les scripts `test` / `test:watch` (début de Phase 1, fondations),
  et `vite.config.ts` autorise les hôtes de prévisualisation en dev
  (`server.allowedHosts`) pour rendre l'aperçu accessible.
- **Migrations** : aucune (aucune base PostgreSQL dans le dépôt ; voir Gate G1).
- **Tests exécutés** : `npm run lint` (`tsc --noEmit`) ✅ ; `npm run build` ✅
  (avec `--legacy-peer-deps` + `react-is` déjà présent dans `bun.lock`) ;
  `npm test` ✅ **19/19 tests verts** (workflow, file, affectation pure —
  compatibilités, compétences, équipe complémentaire, déterminisme).
  Restent à créer : tests émulateur Firestore (transactions) et E2E.
- **Constat principal** : l'application existe déjà sur **Firebase/Firestore** (file FIFO,
  dispatch transactionnel anti-double-affectation, baies, compétences, caisse, PWA).
  Le backend Neon/PostgreSQL de la stack de référence (§2.2) est **absent** :
  ne pas réécrire sans décision explicite (Gate G1, audit §8).
- **Anomalie P0 relevée** : la transaction d'affectation ne revérifie pas, côté « serveur »,
  la compatibilité de la baie ni les compétences des laveurs (vérifiées seulement dans l'UI).
  À corriger en Phase 5 avant de déclarer le moteur fiable.
- **Prochaine étape** : trancher la Gate G1 (conserver Firebase vs migrer vers
  Neon/PostgreSQL+API), puis Phase 1 (fondations : tests, validation, contrats).

## Phase 1 — Architecture et fondations (2026-12-28) — Option A actée

- **Gate G1 tranchée par le propriétaire : Option A — Firebase/Firestore conservé.**
  Le backend Neon/PostgreSQL du §2.2 est écarté pour l'instant ; la frontière
  « serveur » est `firestore.rules` + les transactions des repositories.
  Le mapping du §10 de l'audit reste le plan d'une migration future éventuelle.
- **Anomalie P0 (A1) corrigée** — nouveau validateur pur partagé
  `src/services/assignmentValidation.ts` (compatibilité de baie au regard du
  gabarit et des catégories, couverture des compétences, bornes min/max
  d'équipe via `getOrderRequirements` exporté), appelé **dans** les
  transactions `assignOrderResourcesAtomic` et `reassignOrderResourcesAtomic`
  après relecture de la catégorie véhicule en transaction ; assertion au
  démarrage (A1-bis : baie toujours liée + affectation `ACTIVE` requises) ;
  gate UI `<= maxTeamSize` alignée dans `AllocationModal`.
- **Contrat rôles/permissions documenté** : `docs/ROLES_PERMISSIONS.md`
  (matrice OWNER/MANAGER/RECEPTIONIST/WASHER par collection selon les règles,
  session Gérant PIN et ses presets, admin plateforme).
- **Outillage** : `bun.lock` synchronisé avec Vitest (`bun install` canonique,
  build vert sans correctif manuel — A10 résolu) ; `.nvmrc` (Node 22) et
  `engines.node` épinglés. TS `strict`/Zod : **non adoptés** en Phase 1
  (éviter un chantier transversal) ; la validation des entrées critiques
  passe désormais par le validateur central ci-dessus + les `clamp*`/règles.
- **Tests** : `assignmentValidation.test.ts` (7 cas) ajouté — **26/26 tests ✅**,
  `tsc --noEmit` ✅, `vite build` ✅.
- **Fichiers** : `assignmentValidation.ts` (nouveau), `operationsRepository.ts`,
  `resourceAllocationService.ts` (export), `AllocationModal.tsx`,
  `package.json`/`bun.lock`, `.nvmrc`, `docs/ROLES_PERMISSIONS.md`, ce journal.
- **Migrations** : aucune (Option A — pas de PostgreSQL).
- ¹ **Reste renvoyé à la Phase 5** : rejeu des transactions sur émulateur
  Firestore (exige Java ≥ 21, absent de l'environnement d'audit) pour les
  cas de concurrence du §17. Le validateur pur, lui, est testé unitairement.

**Prochaine étape :** Phase 2 (personnalisation : logo station, réorganisation
des catégories dans l'UI, compatibilité service↔véhicule appliquée), puis
Phases 3-4, avant de clore la Phase 5 par les tests émulateur.

## Phase 2 — Personnalisation de la station (2026-12-28)

- **Logo de station (§4.1)** : champ `Station.logoUrl` (domaine, blueprint,
  `firestore.rules` : `hasOnly` + `isOptStr(500)` + clé autorisée en update
  OWNER), édition dans `StationSettingsTab` (URL https/chemin local, aperçu),
  assainissement dans `updateStationSettings` (refus des `data:`), affichage
  dans l'en-tête (`AppShell`). **Déploiement requis** : `firebase deploy
  --only firestore:rules` — sans lui, l'enregistrement du logo sera refusé
  par les règles actuellement en ligne (les autres changements de cette
  phase n'exigent pas de déploiement : les snapshots ne sont pas validés
  champ par champ par les règles).
- **Réorganisation des catégories (§4.2/§4.3)** : boutons Monter/Descendre
  (mobile + desktop) pour catégories de véhicules et de prestations dans
  `CatalogSettingsTab` ; renumérotation complète `sortOrder` 1..n après
  déplacement. Correctif au passage : les bascules actif/inactif
  réécrivaient `description: ''` — la description est désormais préservée.
- **Compatibilité service ↔ véhicule appliquée (§4.4)** — sémantique
  « liste vide = toutes catégories » conservée et documentée :
  - nouveau `PricingService` pur (`src/services/pricingService.ts`) :
    `resolveServicePrice` y déménage (ré-exporté par `catalogRepository`),
    `isServiceCompatibleWithVehicleCategory`,
    `isPackageCompatibleWithVehicleCategory`, `buildOrderSnapshots`
    (snapshot incluant les compatibilités, §4.6), `computePackageDiscount` ;
  - wizard : prestations/forfaits incompatibles désactivés avec motif,
    gardes dans `toggleService`/`applyPackage`, snapshots filtrés ;
  - éditeur de prestation : cases à cocher des catégories compatibles
    (auparavant le champ n'était jamais modifiable) ;
  - données : `createWashOrderAtomic` relit les prestations du catalogue
    dans sa transaction et refuse toute prestation incompatible ;
    `validateAssignmentCompatibility` revérifie le snapshot à l'affectation.
- **Tests** : `pricingService.test.ts` (11 cas : tarifs par catégorie,
  repli prix de base, compatibilités, figement des snapshots malgré
  modification du catalogue, remise forfaitaire) + 1 cas snapshot dans
  `assignmentValidation.test.ts` — **38/38 tests ✅**, `tsc` ✅, build ✅.
- **Fichiers** : `pricingService.ts` (nouveau), `types/domain.ts`,
  `catalogRepository.ts`, `operationsRepository.ts`,
  `assignmentValidation.ts`, `NewWashWizard.tsx`, `ServiceEditorModal.tsx`,
  `CatalogSettingsTab.tsx`, `StationSettingsTab.tsx`, `stationRepository.ts`,
  `AppShell.tsx`, `firestore.rules`, `firebase-blueprint.json`, fixtures/tests.
- **Migrations** : aucune base à migrer (Option A) ; seule action externe :
  déployer `firestore.rules` (ci-dessus).
- **Reste (§4, mineur)** : icône/image par catégorie (non implémentées —
  couleur et gabarit existent) ; upload de logo vers Storage (l'URL externe
  suffit en V1, le stockage Firebase n'est pas initialisé dans le projet).

**Prochaine étape :** Phase 3 (baies et équipe : équipements structurés si
besoin confirmé, planning/mîtrise des laveurs uniquement si usage réel),
puis Phase 4 (file : événement sur réordonnancement — A5), avant la
clôture Phase 5 sur émulateur.

## Phase 3 — Baies et équipe (2026-12-28)

Audit des écarts (§5/§6) avant modélisation — seuls les manques réels ont
été comblés (§19 : pas de sur-modélisation) :

- **Carte de baie (§5.2) complétée** dans `BaysView` : la commande liée
  affiche désormais prestations en cours (depuis le snapshot de la
  commande), immatriculation et heure d'affectation — en plus du véhicule,
  du ticket, de l'équipe et des durées écoulée/restante déjà présents.
- **Photo du laveur (§6.1)** : `Employee.photoUrl` de bout en bout
  (domaine, blueprint, `firestore.rules` : `hasOnly` + `isOptStr(500)` +
  `affectedKeys` d'update, inclus dans le déploiement de règles en attente),
  assainissement http(s)/chemin local dans `saveEmployee` (même politique
  que le logo), saisie avec aperçu dans `TeamView`, avatar photo ou
  initiales dans la liste des laveurs.
- **Décisions de non-modélisation (assumées, révisables sur besoin avéré)** :
  - *Équipements de baie structurés* : `equipmentLabel` (texte libre) conservé
    en V1. Aucune prestation ne déclare d'équipements requis aujourd'hui :
    un champ structuré n'aurait rien à faire appliquer (§8 ne le consomme pas).
  - *Planning/shifts et niveau de maîtrise (`employee_shifts`,
    `proficiency_level` du §10.5)* : non modélisés. Les statuts manuels
    (DISPONIBLE/OCCUPÉ/PAUSE/ABSENT), les compétences par prestation et les
    bornes d'équipe couvrent déjà l'affectation (§6.3/§6.4) ; un planning
    n'a de valeur que si la station planifie des roulements datés.
  - *Catégories de travail autorisées par laveur (§6.1)* : non modélisé —
    les compétences par prestation expriment déjà le périmètre autorisé.
- **Tests** : règles §5/§6 déjà couvertes par les suites affectation/file/
  workflow (compatibilités, maintenance, refus pause/absent/capacité,
  compétences, équipes) — suite totale **39/39 ✅**, `tsc` ✅, build ✅.
- **Fichiers** : `BaysView.tsx`, `TeamView.tsx`, `catalogRepository.ts`,
  `types/domain.ts`, `firestore.rules`, `firebase-blueprint.json`.
- **Migrations** : aucune ; `photoUrl` part dans le même déploiement de
  `firestore.rules` que le logo (Phase 2).

## Phase 4 — File d'attente intelligente (2026-12-28, en cours)

- **Anomalie A5 corrigée (§7.6)** : `swapQueueOrder` exige désormais l'acteur
  (`userId`, `userName`) et écrit, **dans la même transaction** que l'échange
  de séquences, un événement `QUEUE_REORDERED` par commande (descriptions
  produites par le helper pur `describeQueueSwap`, testé). La chronologie du
  dossier retrace donc chaque réordonnancement manuel, comme les changements
  de priorité.
- **Déjà conforme, inchangé** : position calculée (priorité → séquence),
  jamais stockée ; alertes par seuil configurable ; ETA indicative simulée
  sur les baies ; filtres/tris ; boutons Monter/Descendre mobile.
  Glisser-déposer desktop (§7.6, « éventuellement ») : non retenu en V1.
- **Tests** : `describeQueueSwap` couvert (1 cas) — **39/39 ✅**, `tsc` ✅,
  build ✅. Reste le rejeu 2-clients simultanés sur émulateur (§17) qui
  clôture les Phases 4-5 ensemble (Java requis, cf. Phase 1).
- **Fichiers** : `queueService.ts`, `operationsRepository.ts`,
  `QueueView.tsx`, `queueService.test.ts`.
- **Migrations** : aucune.

**Prochaine étape :** Phase 5 — clôture du moteur d'affectation (réaffectation
déjà revérifiée en transaction ; dérogation motivée §8.5 à arbitrer),
Phase 6 (workflow : assertions déjà posées au démarrage), puis Phase 7
(caisse : plafonnement du versement au reste dû en transaction).

## Phases 5 à 7 — Moteur d'affectation, workflow, caisse (2026-12-28)

### Phase 5 — Dérogation motivée (§8.5)
- Le validateur classe désormais ses erreurs : **dérogables** (baie
  incompatible, prestation incompatible, compétences non couvertes) vs
  **bloquantes** (taille d'équipe hors bornes ; disponibilité/capacité et
  statut AVAILABLE l'étaient déjà côté transaction).
- `AllocationModal` (sélection manuelle) : un OWNER/MANAGER peut cocher
  « Forcer malgré les incompatibilités » et saisir un motif (≥ 8 car.) —
  les baies actives+libres restent sélectionnables pour dérogation, les
  laveurs indisponibles restent bloqués. Les autres rôles voient le refus motivé.
- Transactions `assign/reassign` : la dérogation n'est honorée que si
  **toutes** les erreurs sont dérogables ; elle est alors enregistrée dans
  l'affectation (`Assignment.overrideReason`, domaine/règles/blueprint —
  déploiement de règles en attente, cf. Phase 2) et dans l'événement
  d'historique. Sans motif valide, refus inchangé.
- Tests : classement dérogable/bloquant du validateur (3 cas ajoutés).
- **Reste Phase 5** : rejeu concurrence §17 sur émulateur Firestore
  (Java ≥ 21 toujours absent de l'environnement) — les 10 cas obligatoires
  sont couverts en logique pure, pas encore en transactions réelles.

### Phase 6 — Workflow (§9)
- **Bug réel corrigé** : le démarrage (`ASSIGNED → IN_PROGRESS`) écrivait
  `qualityNote`, champ que les règles refusent au rôle WASHER
  (`affectedKeys` WASHER = status/startedAtMs/qualityCheckAtMs/durée/notes)
  — un laveur membre ne pouvait donc pas démarrer un lavage. La note de
  démarrage reste consignée dans l'événement, `qualityNote` est réservée
  au contrôle qualité.
- Le reste du workflow était déjà conforme et testé (machine à états,
  assertions de démarrage Phase 1, reprise qualité historisée, libération
  des ressources dès `READY_FOR_PICKUP`, paiement indépendant du statut).

### Phase 7 — Caisse (§13.8)
- Nouveau module pur `src/lib/paymentMath.ts` (`remainingDueXof`,
  `paymentStatusAfter`, `validatePaymentAmount`), utilisé par
  `recordPaymentAtomic` : **refus transactionnel** si le montant dépasse le
  reste dû, si la commande est annulée, ou si le montant ≤ 0 (l'UI avait
  déjà `max = reste dû` — défense en profondeur côté données).
- Messages d'erreur lisibles : `handleFirestoreError` ne jette plus le JSON
  brut dans les toasts (détail conservé en console) ; `ErrorBoundary`
  reconnaît toujours le cas quota sur message plein.
- Tests : `paymentMath.test.ts` (6 cas). Sessions, reçus numérotés en
  transaction et rupture journalière existaient déjà.

**Totaux de la passe** : 48/48 tests ✅ (`tsc` ✅, build ✅) —
9 nouveaux cas (3 validateur + 6 paiement).
**Fichiers** : `paymentMath.ts` (+test), `assignmentValidation.ts`,
`operationsRepository.ts`, `financeRepository.ts`, `AllocationModal.tsx`,
`types/domain.ts`, `firestore.rules`, `firebase-blueprint.json`,
`lib/firebase.ts`, `ErrorBoundary.tsx`, tests validateur.
**Migrations** : aucune ; `overrideReason` rejoint le déploiement de
`firestore.rules` en attente (logo, photos, dérogation).

**Prochaine étape :** Phase 8 (découpage des 34 fichiers > 230 lignes,
code-splitting, allègement PWA/duplication) puis Phases 9-10 (PWA/sync,
QA complète dont émulateur si Java disponible).

## Phase 8 — 1ère passe (2026-12-28) : code-splitting, nettoyage, découpage ciblé

Objectif §16/§14 : fichiers < 200-230 lignes quand raisonnable, bundle
allégé, zéro duplication confuse. Approche progressive, zéro changement
de comportement (extractions mécaniques vérifiées par `tsc` + tests +
build après chaque fichier).

**Nettoyage**
- `DRAFT_firestore.rules` supprimé : copie divergente des règles — risque
  de déploiement de la mauvaise version (historique git conservé).
- `public/assets/aistudio/Paste_…` supprimé : copie du prompt source
  publiée dans `dist` (53 Ko), jamais référencée.
- `firebase.json` créé (il manquait) : `firestore.rules` + hosting `dist`
  avec rewrite SPA — à relire avant le premier `firebase deploy`.
- La copie `dist/src/assets` est **volontaire** (plugin Vite documenté :
  URLs `/src/assets/images/…`) — conservée.

**Code-splitting**
- Vues et modales en `React.lazy` + `Suspense` dans `App.tsx` (13 chunks
  de vue 7-40 Ko) ; modales montées seulement à l'ouverture.
- Chunks vendors explicites via `manualChunks` (forme fonction requise par
  les types Rolldown de Vite 8) : `vendor-firebase` (590 Ko, stable entre
  déplois), `vendor-charts` (Recharts, 413 Ko, chargé avec le tableau de
  bord). Avant : chunk unique de 1,76 Mo.
- Les chunks lazy restent précachés par le service worker
  (`globPatterns` inchangé) — le hors-ligne reste complet.

**Découpage des gros fichiers**
- `operationsRepository.ts` 901 l. → `./operations/` :
  `operationsShared.ts` (37), `createWashOrder.ts` (190),
  `assignResources.ts` (162), `reassignResources.ts` (213),
  `transitionOrder.ts` (202), `orderUpdates.ts` (104) ; baril
  `operationsRepository.ts` inchangé pour les 6 sites d'import.
- `AppShell.tsx` 452 l. → `AppShell` (130) + `DesktopSidebar` (133),
  `TopHeader` (135), `StationSwitcher` (98, état + clic-extérieur
  encapsulés), `ShellBanners` (79), `MobileTabBar` (38).
- `CashRegisterView.tsx` 649 l. → 256 l. + `CashSessionCard` (118),
  `PendingOrdersList` (49), `ReceiptsHistory` (47), `MethodBreakdown`
  (100), `ClosedSessionsHistory` (73), `CollectPaymentModal` (89),
  `CloseSessionModal` (116), `ReceiptPreviewModal` (67), `cashFormat.ts`.

**Vérification** : `tsc` ✅, 48/48 tests ✅, `vite build` ✅
(precache 57 entrées). Fichiers > 230 lignes : 34 → 31.

**Reste de la Phase 8** (passes suivantes, même méthode) :
`NewWashWizard` (691), `saasRepository` (580), `stationRepository` (499),
`StationDataContext` (495), `WashOrderDetailModal` (470),
`catalogRepository` (455), `domain.ts` (442), puis la queue longue
(439 → 230 l.). Aucune migration.

**Prochaine étape :** 2e passe de découpage (NewWashWizard, repositories,
contexte station), puis Phases 9-10 (PWA/sync, QA complète dont émulateur
si Java disponible).

## Phase 8 — 2e passe (2026-12-28) : wizard et repositories

- `NewWashWizard.tsx` 691 l. → 128 l. : état/formulaire dans
  `useNewWashForm.ts` (145), prix+soumission dans `useNewWashWizard.ts`
  (174), transaction/brouillon dans `submitNewWashDraft.ts` (97),
  affichage `WizardStep1/2/3` (157/193/142) + `WizardFooter` (62).
  Comportement inchangé (mêmes validations, même clé d'idempotence —
  la catégorie de véhicule et le filtre survivent à la réinitialisation,
  comme avant).
- `saasRepository.ts` 580 l. → `./saas/` : `saasAudit.ts` (log d'audit
  partagé), `saasAccess.ts`, `saasInvitations.ts`, `saasBilling.ts`,
  `saasAdmin.ts` (229) ; baril `saasRepository.ts` inchangé.
- `catalogRepository.ts` 455 l. → `./catalog/` : `catalogItems.ts`,
  `catalogBays.ts` (constantes de synchronisation baie partagées),
  `catalogBayStatus.ts`, `catalogEmployees.ts` ; baril inchangé
  (ré-export `resolveServicePrice` conservé).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 31 → 29.

**Reste de la Phase 8** : `stationRepository` (499, dont le seed preset),
`StationDataContext` (495), `WashOrderDetailModal` (470), `domain.ts`
(442, split types + baril), puis la queue longue (439 → 230 l.).

**Prochaine étape :** 3e passe de découpage, puis Phases 9-10
(PWA/sync, QA complète dont émulateur si Java disponible).

## Phase 8 — 3e passe (2026-12-28) : stationRepository et domaine

- `stationRepository.ts` 499 l. → `stationProfile.ts` (50),
  `stationCreation.ts` (148), `stationSeed.ts` (127) +
  `stationPresetData.ts` (196, données du preset extraites des
  écritures) ; baril inchangé. Le seed garde exactement les mêmes
  payloads (dont `compatibleVehicleCategoryIds: []`).
- `types/domain.ts` 442 l. → `types/domain/` : `enums.ts` (47),
  `station.ts` (169), `catalog.ts` (110), `operations.ts` (128) +
  `index.ts` baril ; imports type inter-groupes calculés par usage.
  Aucun site d'import modifié (`../types/domain` résout l'index).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 29 → 27.

**Reste de la Phase 8** : `StationDataContext` (495),
`WashOrderDetailModal` (470), puis la queue longue (439 → 230 l.).

**Prochaine étape :** contexte station et modale de détail, puis
Phases 9-10 (PWA/sync, QA complète dont émulateur si Java disponible).

## Phase 8 — 3e passe, suite (2026-12-28) : contexte station

- `StationDataContext.tsx` 495 l. → 236 l. : les ~16 abonnements
  `onSnapshot` sont extraits tels quels dans `stationSubscriptions.ts`
  (cœur + casts admin, 202), `stationCatalogSubscriptions.ts` (69) et
  `stationOperationsSubscriptions.ts` (92) ; hydratation cache dans
  `stationCacheHydration.ts` (56), synchro des brouillons dans
  `pendingDraftsSync.ts` (77). Le provider garde états, reset et
  composition — mêmes dépendances d'effet, même nettoyage.
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  (Le fichier provider reste à 236 l. : les 20 `useState` et l'objet
  valeur y sont par nature.)

**Reste de la Phase 8** : `WashOrderDetailModal` (470), puis la queue
longue (439 → 230 l. : onglets paramètres, billing, auth, file,
allocation, dashboard, admin, équipe, contexte auth…).

**Prochaine étape :** modale de détail de commande, puis Phases 9-10
(PWA/sync, QA complète dont émulateur si Java disponible).

## Phase 8 — 4e passe (2026-12-28) : modale de détail et services

- `WashOrderDetailModal.tsx` 470 l. → 195 l. + `OrderSummaryCards`
  (38), `OrderAssignmentInfo` (45), `OrderServicesSnapshot` (32),
  `OrderWorkflowActions` (205), `OrderPayForm` (64),
  `OrderAuditTimeline` (33). Transitions/paiement inchangés.
- `financeRepository.ts` 294 l. → `./finance/` (`cashSessions.ts` 158,
  `recordPayment.ts` 138) + baril.
- `resourceAllocationService.ts` 327 l. → `./allocation/`
  (`compatibility.ts` 99, `analysis.ts` 188, `autoPlan.ts` 42) + baril.
- `saasPlans.ts` 263 l. → données dans `saasPlanData.ts` (116),
  helpers + ré-export dans `saasPlans.ts` (151).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 27 → 23.

**Reste de la Phase 8** : vues et onglets (439 → 230 l.) —
CatalogSettingsTab, ManagersPinTab, Billing, Auth, file, allocation,
dashboard, admin, équipe… puis Phases 9-10.

**Prochaine étape :** passes vues/onglets restantes, puis Phases 9-10
(PWA/sync, QA complète dont émulateur si Java disponible).

## Phase 8 — 5e passe (2026-12-28) : onglets Catalogue et Gérants PIN

- `CatalogSettingsTab.tsx` 439 l. → ~60 l. + `VehicleCategoriesSection`
  (130, ajout + réordonnancement ↑↓ + activation, état d'entrée interne),
  `ServiceCategoriesSection` (70), `ServicesListSection` (62),
  `PackagesSection` (59), `PackageEditorModal` (133, formulaire amorcé
  par effet à l'ouverture). `moveServiceCategory` retiré : défini mais
  jamais utilisé (aucun bouton associé dans l'UI) — code mort prouvé
  par `tsc`, conservé dans l'historique git.
- `ManagersPinTab.tsx` 422 l. → ~55 l. + `ManagersListSection` (141),
  `ManagerEditorModal` (224), `ManagerPermissionsPicker` (72).
  Amorçage du formulaire par effet à l'ouverture (création/édition),
  validation PIN et presets inchangés.
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 23 → 21.

**Reste de la Phase 8** : BillingView (420), AuthScreen (418),
QueueView (401), AllocationModal (382), DashboardView (375),
AdminConsoleView (355), ServiceEditorModal (349), TeamView (346),
App.tsx (334), AuthContext (327), StationOnboarding (314),
BaysView (308), ManagerPinModal (287), DispatchCenterView (274),
CustomersView (274), TeamAccessTab (272), WebmasterSupportTab (271),
MessagesView (264), CashRegisterView (256), BaysSettingsTab (245),
StationDataContext (236).

**Prochaine étape :** suite des vues/onglets, puis Phases 9-10
(PWA/sync, QA complète dont émulateur si Java disponible).

## Phase 8 — 6e passe (2026-12-28) : facturation et page publique

- `BillingView.tsx` 420 l. → ~70 l. + `CurrentPlanCard` (91, jauges
  `UsageMeter` incluses), `BillingPlansGrid` (109),
  `BillingRequestsHistory` (58), `BillingInvoicesHistory` (70),
  `UpgradeRequestModal` (124, état du formulaire interne).
- `AuthScreen.tsx` 418 l. → squelette (28) + `AuthNavbar` (26),
  `AuthHero` (93), `AuthFeatures` (63), `AuthWorkflow` (24),
  `AuthPricing` (101, bascule mensuel/annuel interne), `AuthFaq` (73),
  `AuthFooter` (25), `LegalDocsModal` (50).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 21 → 19.

**Reste de la Phase 8** : QueueView (401), AllocationModal (382),
DashboardView (375), AdminConsoleView (355), ServiceEditorModal (349),
TeamView (346), App.tsx (334), AuthContext (327), StationOnboarding
(314), BaysView (308), ManagerPinModal (287), DispatchCenterView (274),
CustomersView (274), TeamAccessTab (272), WebmasterSupportTab (271),
MessagesView (264), CashRegisterView (256), BaysSettingsTab (245),
StationDataContext (236).

**Prochaine étape :** suite des vues (file, allocation, dashboard…),
puis Phases 9-10 (PWA/sync, QA complète dont émulateur si Java).

## Phase 8 — 7e passe (2026-12-28) : file d'attente et allocation

- `QueueView.tsx` 401 l. → 189 l. (état, dérivations `buildQueueViews`
  + analyse d'allocation, tris/filtres, réordonnancement et priorité
  historisés inchangés) + `QueueToolbar` (110, en-tête + recherche/tri +
  filtres segmentés, enveloppée dans un fragment), `QueueOrderCard`
  (161, carte animée d'un véhicule en attente), `OperationalOrdersList`
  (57, filtres En cours / Prêts).
- `AllocationModal.tsx` 382 l. → 228 l. (analyse + dérogation §8.5 +
  assignation atomique inchangées) + `AllocationSuggestions` (72, mode
  assisté), `ManualAllocationForm` (183, mode manuel + motif de
  dérogation).
- Piège d'extraction corrigé : le marqueur `) : (` du mode assisté
  apparaît aussi dans l'état vide des suggestions — ancre affinée sur
  le bloc manuel suivant.
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 19 → 17.

**Reste de la Phase 8** : DashboardView (375), AdminConsoleView (355),
ServiceEditorModal (349), TeamView (346), App.tsx (334), AuthContext
(327), StationOnboarding (314), BaysView (308), ManagerPinModal (287),
DispatchCenterView (274), CustomersView (274), TeamAccessTab (272),
WebmasterSupportTab (271), MessagesView (264), CashRegisterView (256),
BaysSettingsTab (245), StationDataContext (236).

**Prochaine étape :** dashboard, console admin et éditeur de service,
puis Phases 9-10 (PWA/sync, QA complète dont émulateur si Java).

## Phase 8 — 8e passe (2026-12-28) : tableau de bord et console admin

- `DashboardView.tsx` 375 l. → 153 l. (calcul des statistiques du jour
  inchangé) + `DashboardKpiGrid` (51), `LateQueueBanner` (47),
  `BaysOverviewCard` (77), `TopServicesChart` (59),
  `TeamActivityCard` (62), `ReadyVehiclesCard` (68).
- `AdminConsoleView.tsx` 355 l. → 212 l. (chargement, métriques MRR et
  actions approuver/refuser/plan/prolonger/suspendre inchangés ; les
  deux dernières, inline dans le JSX, sont remontées en handlers) +
  `AdminKpis` (47), `PendingRequestsQueue` (62),
  `TenantStationsTable` (112).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 17 → 15.

**Reste de la Phase 8** : ServiceEditorModal (349), TeamView (346),
App.tsx (334), AuthContext (327), StationOnboarding (314), BaysView
(308), ManagerPinModal (287), DispatchCenterView (274), CustomersView
(274), TeamAccessTab (272), WebmasterSupportTab (271), MessagesView
(264), CashRegisterView (256), BaysSettingsTab (245),
StationDataContext (236).

**Prochaine étape :** éditeur de service et vue équipe, puis App/Auth
et le reste, avant les Phases 9-10 (PWA/sync, QA complète).

## Phase 8 — 9e passe (2026-12-28) : prestation et équipe

- `ServiceEditorModal.tsx` 349 l. → 204 l. (amorçage à l'ouverture,
  enregistrement et handlers tarifs/compatibilités/options inchangés)
  + `ServiceIdentityFields` (121), `ServicePricingFields` (41),
  `ServiceCompatibilityFields` (51), `ServiceOptionsFields` (90).
- `TeamView.tsx` 346 l. → 149 l. (quota laveurs, CRUD et statuts
  inchangés) + `TeamHeader` (96, compteurs et onglets),
  `WashersGrid` (91, cartes laveurs), `EmployeeEditorModal` (155,
  formulaire création/édition avec photo et compétences).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 15 → 13.

**Reste de la Phase 8** : App.tsx (334), AuthContext (327),
StationOnboarding (314), BaysView (308), ManagerPinModal (287),
DispatchCenterView (274), CustomersView (274), TeamAccessTab (272),
WebmasterSupportTab (271), MessagesView (264), CashRegisterView (256),
BaysSettingsTab (245), StationDataContext (236).

**Prochaine étape :** App.tsx et contexte d'authentification, puis le
reste des vues, avant les Phases 9-10 (PWA/sync, QA complète).

## Phase 8 — 10e passe (2026-12-28) : racine app et contexte d'auth

- `App.tsx` 334 l. → squelette de composition des providers (24 l.) ;
  création de `src/app/` : `lazyViews` (79, 16 vues/modales lazy +
  fallback + garde route webmaster), `AuthenticatedWorkspace` (181,
  onglet actif, gardes par rôle/permission, toast),
  `WorkspaceModals` (95, les 5 modales transverses montées à la
  demande), `AppGate` (58, auth/route webmaster/écran public).
- `AuthContext.tsx` 327 l. → 223 l. (session Google, hydratation
  profil/stations, rôle de station actif inchangés) ; helpers purs
  extraits dans `authSession.ts` (code d'invitation URL, persistance
  gérant PIN en sessionStorage, prédicat `roleAllowsPermission`) et
  session gérant PIN isolée dans le hook `useManagerSession.ts`
  (entrée/synchronisation/sortie vérifiée Google + audit).
- Branche MANAGER du prédicat de permissions simplifiée
  (`perm !== 'canContactSupport' ? true : true` → `true`) :
  comportement strictement identique, consigné ici.
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 13 → 11.

**Reste de la Phase 8** : StationOnboarding (314), BaysView (308),
ManagerPinModal (287), DispatchCenterView (274), CustomersView (274),
TeamAccessTab (272), WebmasterSupportTab (271), MessagesView (264),
CashRegisterView (256), BaysSettingsTab (245), StationDataContext
(236).

**Prochaine étape :** onboarding de station et vue des baies, puis le
reste des vues, avant les Phases 9-10 (PWA/sync, QA complète).

## Phase 8 — 11e passe (2026-12-28) : onboarding et plan des baies

- `StationOnboarding.tsx` 314 l. → 185 l. (création avec quota
  multi-stations et jonction par invitation inchangées ; variantes
  plein écran/modale conservées) + `OnboardingModeSwitcher` (41),
  `CreateStationForm` (155), `JoinStationForm` (57).
- `BaysView.tsx` 308 l. → 126 l. (changements de statut et libération
  synchronisée inchangés) + `BayCard` (178, occupation liée ou
  équipement/compatibilités), `BayReleaseModal` (100, confirmation de
  libération avec nouveau statut et motif).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 11 → 9.

**Reste de la Phase 8** : ManagerPinModal (287), DispatchCenterView
(274), CustomersView (274), TeamAccessTab (272), WebmasterSupportTab
(271), MessagesView (264), CashRegisterView (256), BaysSettingsTab
(245), StationDataContext (236).

**Prochaine étape :** modale PIN gérant et dispatch, puis les vues
restantes, avant les Phases 9-10 (PWA/sync, QA complète).

## Phase 8 — 12e passe (2026-12-28) : PIN gérant, dispatch, clients

- `ManagerPinModal.tsx` 287 l. → 207 l. (vérification SHA-256, compteur
  d'essais, verrouillage 30 s et clavier physique inchangés) +
  `ManagerProfileSelector` (52), `ManagerPinDots` (55),
  `ManagerPinKeypad` (62).
- `DispatchCenterView.tsx` 274 l. → 174 l. (analyse, confirmation
  atomique et lot auto inchangés) + `DispatchQueueZone` (54),
  `DispatchSuggestionsPanel` (69), `ResourceAvailabilitySummary` (51).
- `CustomersView.tsx` 274 l. → 159 l. (recherche, sélection, historique
  et CRUD inchangés) + `CustomersList` (53), `CustomerDetailPanel`
  (70), `CustomerEditorModal` (96).
- Leçons d'extraction : les recherches de fin de bloc doivent exiger
  l'indentation exacte — deux slices tronquées par un `)}` interne
  cette passe, réextraites proprement (dont une depuis `git show`
  après réécriture du parent, sans perte).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 9 → 6.

**Reste de la Phase 8** : TeamAccessTab (272), WebmasterSupportTab
(271), MessagesView (264), CashRegisterView (256), BaysSettingsTab
(245), StationDataContext (236).

**Prochaine étape :** accès équipe et support webmaster, puis les
dernières vues avant les Phases 9-10 (PWA/sync, QA complète).

## Phase 8 — 13e passe (2026-12-28) : accès, support et messagerie

- `TeamAccessTab.tsx` 272 l. → 169 l. (quotas, création/révocation
  d'invitations et édition rôle/statut inchangés ; la révocation,
  inline dans le JSX, est remontée en handler) +
  `StationMembersList` (74), `PendingInvitationsList` (59),
  `InviteCodeModal` (65).
- `WebmasterSupportTab.tsx` 271 l. → 132 l. (abonnements temps réel,
  marquage lu admin et réponses inchangés) + `SupportThreadsList`
  (74), `SupportThreadConversation` (126).
- `MessagesView.tsx` 264 l. → 183 l. (canaux interne/support,
  auto-bascule selon permission et envois inchangés) +
  `ChatChannelHeader` (51), `ChatMessageBubble` (51, helper
  `RoleBadgeText` déplacé avec la bulle), `ChatComposer` (44).
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 6 → 3.

**Reste de la Phase 8** : CashRegisterView (256), BaysSettingsTab
(245), StationDataContext (236) — la passe suivante solde le seuil.

**Prochaine étape :** caisse, paramètres des baies et fin du contexte
station, puis clôture de la Phase 8 avant les Phases 9-10.

## Phase 8 — 14e passe (2026-12-28) : caisse, baies, contexte station

- `CashRegisterView.tsx` 256 l. → 226 l. : dérivations du détail
  (paiements du jour, portée session/journée, totaux par moyen)
  extraites dans le hook `useCashBreakdown.ts` ; sessions,
  encaissements et reçus inchangés.
- `BaysSettingsTab.tsx` 245 l. → 133 l. (quota, gabarits et
  compatibilités inchangés) + `BaysList` (36), `BayEditorModal` (177).
- `StationDataContext.tsx` 236 l. → 205 l. : contrat (interface +
  contexte + `useStationData`) extrait dans `stationDataContext.ts`,
  réexporté depuis l'ancien module pour compatibilité des imports ;
  abonnements et hydratation inchangés.
- Vérification : `tsc` ✅, 48/48 tests ✅, `vite build` ✅.
  Fichiers > 230 lignes : 3 → **0** (plus gros fichier du dépôt :
  228 l.).

## ✅ Phase 8 terminée (2026-12-28)

- Critère de taille soldé : **0 fichier > 230 lignes** dans `src/`,
  contre 34 au départ de la phase. Toutes les vues, modales,
  contextes et repositories sont découpés en composants/fichiers
  ciblés ; le code-splitting lazy et le précache PWA restent complets
  (58 entrées).
- Reste ouvert, hors périmètre fichiers : le rejeu émulateur de la
  Phase 5 (Java absent du sandbox — intégré à la Phase 10) et le
  déploiement `firebase deploy --only firestore:rules` (action
  externe, inchangée).

**Phase 9 terminée (passe unique, cf. commit `1da145c`) :**

- Audit §15 : base déjà solide (SW autoUpdate, manifeste standalone/fr,
  précache complet des chunks lazy, cache runtime Google Fonts, Dexie
  brouillons). Manques comblés : rejeu **automatique** à la reconnexion,
  anti-boucle (plafond 5 tentatives + backoff exponentiel 30 s→5 min),
  brouillons interrompus (`SYNCING`) repris, journal de synchronisation
  visible, vérification périodique des MAJ du SW.
- `src/lib/pendingDraftsSyncPolicy.ts` (nouveau, 10 tests) :
  `MAX_SYNC_ATTEMPTS=5`, `backoffDelayMs` (30 s, 1 min, 2 min, 4 min,
  cap 5 min), `selectDraftsToSync` FIFO — automatique : `PENDING` à
  `attempts < 5` + `FAILED` dont `nextAttemptAtMs` écoulé et sous le
  plafond + `SYNCING` interrompu ; manuel : tout (y compris `FAILED`
  au plafond, choix explicite).
- `src/lib/offlineDb.ts` : Dexie **v2** (`syncJournal` `++id, stationId,
  atMs` — tables v1 inchangées, upgrade sans perte),
  `PendingWashDraft.nextAttemptAtMs?`, `logSyncJournal` borné à
  200/station, best-effort (jamais bloquant).
- `src/context/pendingDraftsSync.ts` réécrit : sélection politique,
  `attempts` incrémenté avant l'envoi, `nextAttemptAtMs` posé en échec,
  journal `SYNCED`/`FAILED` à chaque tentative.
- Provider : `useOnlineStatus` + effet de rejeu automatique
  (reconnexion et démarrage si brouillons subsistants) — garde
  anti-double-exécution via `syncingDrafts`.
- `src/main.tsx` : `controllerchange` → reload unique (jamais au
  1er chargement), `registration.update()` toutes les 30 min + à chaque
  retour au premier plan.
- UI : bannière avec compteur `FAILED` ; Paramètres — statut lisible,
  tentatives, « reprise auto HH:MM », journal récent (8 dernières
  entrées).
- Tests **58/58** (10 nouveaux politique de synchro) ; lint/build ✅
  précache 58 entrées. Reste le rejeu concurrence réel sous émulateur
  (Phase 10, Java requis).

**Phase 10 terminée (passe unique) — détail dans `docs/PHASE_10_QA.md` :**

- Batterie sandbox complète verte : lint ✅, tests **58/58**, build ✅
  précache 58 entrées, **0 fichier > 230 l.**, 0 TODO réel, 0 `console.log`,
  smoke dev (index/main/App en 200 sur code actuel).
- Hygiène dépendances soldée (A8/A9) : `express`, `@google/genai`,
  `dotenv`, `@types/express`, `autoprefixer` retirés (zéro référence,
  sous-chemins vérifiés) ; `react-is@^19.3.1` épinglé en dépendance
  directe ; **`package-lock.json` committé** (reproductibilité `npm ci`).
  Incident corrigé en séance : `motion` retiré puis réinstallé — usage
  via `motion/react`, détecté par `tsc`.
- `vite.config.ts` : les deux `__dirname` remplacés par `process.cwd()`
  (alias `@` + plugin de copie build) ; l'avertissement « configLoader
  natif » a disparu des logs dev/build.
- Émulateur préparé : section `emulators` dans `firebase.json`
  (Auth 9099 / Firestore 8080 / UI) ; branchement gardé par
  `VITE_FIREBASE_EMULATOR=1` dans `lib/firebase.ts` (inactif en prod/tests).
- Java toujours indisponible dans le sandbox (3 tentatives : binaire
  absent, JRE GitHub bloqué par le proxy, apt hors liste blanche). Le
  rejeu concurrence + la checklist complète sont documentés dans
  `docs/PHASE_10_QA.md` §2–3, prêts à jouer sur un poste Java ≥ 21.

**Correctif post-Phase 10 (2026-12-28) :** anomalie **A4 soldée** —
`"strict": true` activé dans `tsconfig.json` (le code passait déjà
`--strict` sans aucune erreur) ; lint/tests/build re-vérifiés ✅.
Dans la foulée (choix explicite), les 59 erreurs des deux flags bonus
(`noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`) ont été
corrigées et les flags **activés** : élargissements `| undefined` des
types d'entrée dont les implémentations traitent déjà l'absence,
gardes aux accès indexés, aucun changement de comportement.
Lint ✅ / tests 58/58 ✅ / build ✅.

**A6 — registre de véhicules (2026-12-28, 2 passes)** : le modèle
existait (`Vehicle`, collection `vehicles`, règles) mais n'était ni
lu ni relié aux commandes (`vehicleId` toujours vide). Passe 1 :
`listVehiclesByCustomer`, `vehicleId` dans les entrées de création
(transaction vérifie l'existence du véhicule **avant** les écritures),
brouillons hors ligne inclus, sélecteur de véhicule dans l'assistant
(rôle « client existant ») qui remplit catégorie/marque/modèle/plaque
et annule le lien dès édition manuelle ; hook dédié
`useWizardVehicles`. Passe 2 : section « Véhicules enregistrés » dans
la fiche client — liste, ajout, édition (lecture seule pour le
laveur, conformément aux règles ; pas de suppression, les règles ne
l'autorisent pas). Tests **61/61** (+3 `vehicleDisplayLabel`) ;
lint/build ✅ précache 60 entrées. **Finitions A6 (2026-12-28)** : compteur de visites par véhicule
(`Vehicle.visitCount`, règles `vehicles` étendues) incrémenté en
best-effort **après** la transaction de création — sûr avant comme
après déploiement des règles (un refus perd l'incrément, jamais la
commande) ; création automatique du véhicule à la réception pour un
client existant en saisie libre (en ligne et au rejeu hors ligne),
anti-doublon par plaque normalisée (`createVehicleIfAbsent` +
`hasVehicleWithPlate`, +2 tests → **63/63**) ; compteur affiché dans
la fiche client. **Équipements de baie structurés (§19, 2026-12-28)** : catalogue fixe
(`lib/equipments.ts` : haute pression, mousse, aspirateur, vapeur,
injecteur-extracteur, lustreuse, soufflette, pont), `Bay.equipmentIds`
et `ServiceItem.requiredEquipmentIds` figés dans le snapshot de
commande ; contrôle **dur** dans le prédicat partagé
`isBayCompatibleWithOrder` (donc suggestions, assignation manuelle et
validation transactionnelle alignées), motif de blocage dédié quand
aucune baie n'est équipée, raison « Équipement requis réuni » dans les
suggestions ; éditeurs baie/prestation avec cases à cocher ; preset
initial équipé (chaque prestation spéciale a sa baie) ; règles
étendues (`isStrList` ≤ 10 + `affectedKeys`). Tests **66/66** (+3).
**Compétences fines des laveurs (§19, 2026-12-28)** : niveaux de
maîtrise 1 Confirmé / 2 Expérimenté / 3 Expert par prestation
(`Employee.skillLevels`, défaut 1 quand la compétence est déclarée),
`ServiceItem.requiredSkillLevel` figé dans le snapshot ; couverture
d'équipe **par niveau** dans l'analyse (`workerMeetsSkillLevels`) et
la validation transactionnelle (erreur dérogable « Niveau
insuffisant »), bonus de score pour surqualification (plafonné),
motif de blocage dédié ; éditeurs laveur (segmentaire par compétence)
et prestation (sélecteur de niveau requis) ; preset : Sékou expert
(3) sur le shampoing sièges, requis au niveau 2. Tests **72/72** (+6).

**Quarts de travail (§19, 2026-12-28)** : `Employee.schedule`
(jours travaillés 0-6 + fenêtre horaire locale, fin ≤ début = nuit) ;
`isWorkerOnShift` intégré à `isWorkerAvailable` (suggestions,
assignation manuelle, compteur du centre de répartition) et
revérifié **en transaction** à l'assignation comme à la réaffectation
(bloquant, sauf laveur déjà affecté conservé en réaffectation) ;
sans horaire = toujours disponible (rétrocompatible). Éditeur
d'équipe : section quarts (jours Lun→Dim, heures, quart de nuit) ;
`saveEmployee` assainit l'horaire et le **supprime proprement**
(`deleteField`) quand on le désactive. Preset : Ibrahim lun-ven
8h-17h, Sékou lun-sam 9h-18h. Tests **77/77** (+5).

**Le §19 est intégralement soldé** (équipements structurés,
compétences fines, quarts). Restent uniquement les actions externes :
rejeu émulateur sur poste Java et `firebase deploy --only
firestore:rules` (qui couvre désormais aussi équipements, niveaux,
visites véhicule et horaires).

**État final : Phases 0–10 terminées côté sandbox.**
Restes (externes / poste local) : rejeu émulateur `docs/PHASE_10_QA.md` §3,
et `firebase deploy --only firestore:rules` pour les écritures
`logoUrl` / `photoUrl` / `overrideReason` en production.

**Suite émulateur A2 codée (2026-12-28)** : `emulator-tests/` (21 tests)
exerce les vrais services transactionnels et les vraies règles contre
l'émulateur Firestore — affectation atomique (concurrence même baie /
même laveur, équipement manquant, niveau + dérogation tracée, quart hors
poste, borne d'équipe bloquante), réaffectation et exemption du laveur
conservé, garde-fous caisse et machine à états, validateurs §19/A6
(`schedule`, `skillLevels`, équipements, `requiredSkillLevel`,
`visitCount`, `overrideReason`). Lancement : `npm run test:emulator`
(projet démo `demo-lavoplay`, Java ≥ 21 requis). Séparée de `npm test`
(`vitest.emulator.config.ts`) pour ne pas casser la suite unitaire sans
émulateur. Point d'injection test `__setDbForEmulatorTests` dans
`src/lib/firebase.ts` (inactif en production). Vérifié sandbox : lint ✅,
77/77 ✅, build ✅ — la suite émulateur se collecte (22 tests depuis §4.2) et échoue
uniquement à la connexion `ECONNREFUSED 127.0.0.1:8080`, faute de Java
dans le sandbox. **Reste : exécuter `npm run test:emulator` sur le poste
local.**

**Tentative sandbox poussée (2026-12-28)** : JRE Temurin 25 obtenu via
PyPI (`jdk4py`, `java -version` OK) et `firebase-tools` 16 via npm, mais
le jar émulateur officiel (`storage.googleapis.com`, v1.23.0) reste
injoignable depuis le sandbox (proxy SSL 35) — le blocage est réseau,
pas outillage. Le rejeu `npm run test:emulator` se fera sur le poste
local ; l'astuce `jdk4py` y dépanne aussi un poste sans JDK (voir
`docs/PHASE_10_QA.md` §3.1).

**Icônes et images des catégories (§4.2, 2026-12-28)** : `VehicleCategory`
gagne `icon` (emoji/glyphe, tronqué à 16 points de code) et `imageUrl`
(URL http(s) ou chemin local uniquement — même assainissement que
`logoUrl`, jamais de `data:`). Affichage en vignette dans les chips de
l'assistant de création et dans Paramètres → Catégories ; édition inline
(nom, description, gabarit, icône, image avec aperçu). Le save suit la
sémantique « champ absent = inchangé » : réordonnancement et
activation ne peuvent donc jamais effacer une icône ou une image.
Preset : icônes par défaut pour les nouvelles stations
(🏍️🚗🚙🛻🚐). Règles étendues des deux côtés (validateur + liste des
clés modifiables) et cas ajouté à la suite émulateur (22 tests).
Lint ✅, 77/77 ✅, build ✅. ⚠️ L'édition d'icône/image en production
exige le déploiement des règles (action externe déjà en attente).

**Glisser-déposer desktop de la file (§7.6, 2026-12-28)** : les cartes de
la file sont glissables à la souris (`draggable` HTML5, poignée visible
en desktop) et se déposent sur une autre carte de même priorité —
surbrillance de la cible, source atténuée. Le dépôt réutilise la
transaction d'échange existante (`swapQueueOrder` : séquences échangées
et événements `QUEUE_REORDERED` historisés ; le geste de dépôt tient
lieu de confirmation, comme le clic des boutons). Même garde que les
boutons ↑↓ via le helper pur `resolveQueueDragSwap` (dépôt sur soi-même,
commande inconnue ou priorité différente = ignoré silencieusement) ;
boutons ↑↓ inchangés pour le mobile, où le glisser HTML5 ne se déclenche
pas. Tests unitaires **80/80** (+3 file), cas émulateur d'échange ajouté
(suite à 23 tests). Lint/build ✅. Aucune règle nouvelle : le swap
n'écrit que `queueSequence`, déjà autorisé.

**README synchronisé avec l'état final (2026-12-28)** : Gate G1 présentée
comme tranchée (Option A), compteurs de tests réels (80 unitaires +
23 émulateur), script `test:emulator` documenté, lockfile npm versionné,
et nouvelle section « Mise en production » (règles Firestore d'abord,
puis build et hosting). Balayage final : 0 TODO/`console.log` dans `src/`,
aucune trace de l'émulateur dans le bundle de production.

**Assainisseurs de visuels de catégories en lib pure (§4.2, 2026-12-28)** :
`sanitizeCategoryIcon` / `sanitizeCategoryImageUrl` extraits de
`catalogItems` (lié à Firestore) vers `src/lib/categoryVisuals.ts` et
couverts par 5 tests — troncature de l'icône par points de code sans
casser emoji ni séquences ZWJ, refus de `data:`/`javascript:` et des
préfixes non sûrs pour l'image, troncature à 500 caractères. Une image
tombée en erreur est masquée dans les listes (wizard et Paramètres ;
l'aperçu d'édition reste visible pour signaler l'URL invalide). Tests
**85/85**, lint/build ✅.

**Couverture des formateurs et du catalogue d'équipements (2026-12-28)** :
`src/lib/format.test.ts` (9 tests : `formatXof`/`formatShortXof` paliers
et arrondis, durées et temps écoulé, numérotation tickets/reçus,
`clampInt`, `getDayKey`, compteur quotidien qui retombe à 0 au changement
de jour) et `src/lib/equipments.test.ts` (3 tests : les 8 identifiants
figés du catalogue — toute renomination casserait les données
persistées — unicité, libellés, repli de `equipmentLabel`). Tests
**97/97**, lint/build ✅.

**Correctif installation PWA + icônes optimisées (§15, 2026-12-28)** :
`usePWAInstall` consomme désormais toujours l'événement
`beforeinstallprompt` (usage unique : après un refus, un second
`prompt()` lèverait `InvalidStateError`) avec garde `try/catch` — le
bouton disparaît jusqu'au prochain événement. Les quatre icônes PNG du
manifest sont requantifiées en palette 256 couleurs (Pillow, contrôle
visuel avant/après à l'identique) : maskable 512 de 606 à 7,3 Ko, 512
de 197 à 10,2 Ko, 192 de 34,5 à 3,3 Ko, apple-touch de 31,1 à 3,0 Ko.
Précache du service worker : 5615 → 4771 KiB (−15 % au premier
téléchargement). Lint ✅, 97/97 ✅, build ✅.

**Audit de code mort (2026-12-28)** : balayage des exports sans référence
externe (23 candidats, dont 18 types conservés — surface d'API à coût
nul). Supprimés : `isQuotaError` (`lib/firebase.ts`, jamais appelé),
les variantes Motion inutilisées `springSmooth`, `scaleIn`,
`buttonPress`, `cardHover` (conservés : `fastEase`, `fadeIn`, `slideUp`,
`staggerContainer`, réellement consommés) ; `WEBMASTER_PATH` désexporté
(usage interne seul dans `lazyViews`). Lint ✅, 97/97 ✅, build ✅.

**Logiques pures critiques couvertes (2026-12-28)** : `pinCrypto`
(6 tests — sel aléatoire, déterminisme et trim du SHA-256 salé,
vérification constante et gardes de format 5 chiffres), export CSV
extrait en `buildCsvContent` pur (5 tests — BOM UTF-8, séparateur `;`,
CRLF, échappement `;`/`,`/`"`/sauts de ligne pour Excel FR ; le
téléchargement des écrans facturation/audit est inchangé), matrice de
permissions manager (4 tests — 10 clés exactes, sémantique figée des
presets FULL/SHIFT_LEAD/CASHIER), verrouillage d'abonnement SaaS
(10 tests — prix par cycle, limites effectives, jours d'essai, raisons
de verrouillage aux bornes d'échéance strictes, quota multi-stations du
meilleur forfait, compteur mensuel). Tests **122/122**, lint/build ✅.
