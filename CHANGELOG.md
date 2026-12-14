# Changelog

Toutes les modifications notables de ce projet sont consignées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
versions selon [SemVer](https://semver.org/lang/fr/).

## [Unreleased]

### Ajouts

- **Version web** : Beta s'utilise dans un navigateur, Bluefy sur iPhone
  (Web Bluetooth) et Chrome sur Android, à
  https://sebastienfabie.fr/kilterboard-project/. Publiée par GitHub Pages
  à chaque fusion dans `main`.

## [0.2.0] — 2026-12-09

Première version déployée (API sur Railway), pour des amis choisis.

### Ajouts

- **Board Kilter en Bluetooth** : connexion à la board depuis Home, ampoule
  pour allumer un bloc, mode « suivre » qui affiche chaque bloc ouvert.
- **Données Kilter** : matériel (prises, LED, tailles) et plus de 17 000
  blocs importés des snapshots publics de boardsesh, avec leurs statistiques.
  Image réelle de la board et couleurs des prises de l'app Kilter.
- **Inclinaison** : un même bloc à une autre inclinaison est un autre bloc
  (ascensions, likes, playlists, cotation). Explore toujours à une
  inclinaison, 40° par défaut.
- **Cotation communautaire** : médiane des grades ressentis à partir de 5
  votes, sinon cotation de départ (créateur ou Kilter). Échelle Font ou V au
  choix.
- **Création de bloc** : brouillons (45 prises, 2 départs et 2 fins au plus,
  3 tags), publication, mes blocs sur le profil.
- **Bibliothèque** : favoris (Liked), playlists, brouillons, historique des
  ascensions et des sessions, swipe entre les blocs.
- **Retours des grimpeurs** : bug ou idée envoyés depuis l'app, avec les
  derniers écrans et erreurs.
- **App sur invitation** : inscription avec un code de 48 h créé par
  l'admin ; toutes les routes exigent un compte.
- **Production** : environnement vérifié au démarrage, mot de passe admin
  par variable d'environnement, déploiement Railway.
- **Identité** : l'app s'appelle Beta, avec son logo.

### Changements

- **Expo SDK 58** et development build iOS (SDK 55 auparavant).

- **Journal de session** : nouvelle table `session_entries`, une ligne par
  passage sur un bloc pendant une session. Un même bloc peut ainsi figurer
  dans plusieurs sessions, et plusieurs fois dans la même. La colonne
  `ascents.session_id` est supprimée, ses données reprises par la migration.
- **`POST /ascents` consigne l'ascension dans la session en cours** quand
  `sessionId` est absent. Un `sessionId: null` explicite la laisse hors
  session. C'est un changement de contrat : auparavant, un champ absent
  signifiait « hors session ». La réponse ne contient plus `sessionId`.
- **`PATCH /ascents/:id` consigne un passage** quand il enregistre une séance
  ou clôt un projet.
- **`GET /sessions/active` renvoie `entries`** (les passages, avec les essais
  et le statut de chacun) à la place de `ascents`. `GET /sessions/me` compte
  `_count.entries`.
- **Fermeture automatique des sessions oubliées** : une session sans aucun
  bloc loggé depuis 2 h est fermée par le serveur, à la date de sa dernière
  activité. Elle ne bloque plus le démarrage d'une nouvelle session.
- **Mobile — écran Session** : démarrage et fin de session, chrono, stats de
  la séance, projets à reprendre et liste des blocs loggés.
- **Mobile — confirmation après un log** : un toast s'affiche et le bouton
  passe sur « Logged » le temps de la confirmation, sans pouvoir être
  retapé. Auparavant, logger un bloc déjà envoyé ne donnait aucun retour.
- **Mobile — état de la session dans le header** : une pastille indique sur
  tous les onglets si une session tourne, avec son chrono, et mène à l'écran
  Session.
- **Historique des sessions** : nouvelle route `GET /sessions/:id` (détail
  d'une session avec ses passages). Côté mobile, l'onglet Session liste les
  séances passées quand aucune ne tourne, et chacune ouvre son compte rendu.
- **Add to playlist** : depuis le détail d'un bloc, une feuille liste ses
  playlists, ajoute ou retire le bloc d'un tap et permet d'en créer une.
  `GET /playlists/me` accepte `boulderId` et indique alors, pour chaque
  playlist, si elle contient déjà le bloc (`containsBoulder`).
- **Mobile — détail d'une playlist** : ses blocs, le retrait d'un bloc, la
  suppression de la playlist et son édition (nom, description, publique ou
  privée), réservés au propriétaire. Les lignes de Library
  y mènent. `GET /playlists/:id` renvoie désormais les blocs dans un ordre
  stable (position, puis ajout le plus récent).
- **Prises réelles de la Kilter Board Original** : le matériel (prises, tailles,
  positions LED) est importé du catalogue public de boardsesh par
  `pnpm --filter api db:import-catalog`, à lancer avant `db:seed`. Nouvelles
  tables `board_sizes` et `hold_leds` ; `holds` reçoit l'id Kilter du
  placement et son set ; `boards` reçoit une taille ; `board_layouts` perd
  `width` et `height`. Taille importée : 12 x 12 with kickboard.
  Changement cassant : une base existante est à remettre à zéro.
- **`GET /board-sizes` et `GET /board-sizes/:id`** (module `boards`) : les
  tailles importées, puis le cadre d'une taille et ses prises, chacune avec sa
  position LED.
- **Cotation de départ par inclinaison** : `boulder_angles.base_grade_id`.
  La règle de cotation communautaire l'applique à toute inclinaison qui en a
  une (et non plus seulement à celle du créateur) ; `GET /boulders/:id`
  renvoie `baseGradeRank` par inclinaison.
- **Blocs Kilter** : `pnpm --filter api db:import-climbs`, après
  `db:import-catalog` et `db:seed`, importe les blocs grimpés par au moins 20
  personnes (16 301), avec une cotation de départ à chaque inclinaison cotée
  et leurs statistiques Kilter (`kilter_angle_stats`). Ils appartiennent au
  compte système `kilter` ; le pseudo du setter est dans `setterName`,
  affiché sur les cartes et le détail, et cherché par le filtre « creator ».
- **Explore toujours à une inclinaison** (changement de contrat) :
  `GET /boulders` exige `angle`. Une carte est le bloc à cette inclinaison :
  il n'apparaît que s'il y est coté, avec la cotation, les ascensions et la
  note de cette inclinaison ; le filtre de cotation porte sur elle. Tri par
  popularité Kilter à cette inclinaison (`boulder_angles.kilter_ascensionists`),
  puis par nos ascensions. Mobile : 40° par défaut, bouton d'inclinaison dans
  l'en-tête d'Explore, l'inclinaison ne s'efface plus avec les filtres.
- **Statistiques Kilter affichées à part des nôtres** : `kilterAscensionists`
  et `kilterQuality` (note sur 5) sur les cartes d'Explore, à l'inclinaison de
  la carte, et par inclinaison dans `angleGrades` du détail. Mobile :
  « 104k on Kilter · ★ 3.1 » sur la carte (nos ascensions à la suite, « in
  app »), et « On Kilter at 40° · … » sous les statistiques du détail. Les
  chiffres ne sont jamais additionnés : grimpeurs Kilter contre nos lignes
  d'ascension.
- **Mobile — plan de la board** : le détail d'un bloc dessine le vrai cadre de
  la taille et toutes ses prises, au lieu d'une grille 12 × 12.

### Corrections

- **Déconnexions intempestives** : le serveur gardait un seul refresh token
  par compte et supprimait les autres à chaque connexion, si bien qu'une
  connexion ailleurs déconnectait le téléphone. Il en garde désormais un par
  appareil, et accepte encore 60 s un token déjà utilisé (réponse perdue,
  app rechargée). `POST /auth/logout` ne déconnecte que l'appareil qui
  envoie son refresh token.
- **Mobile — déconnexion sur une simple panne réseau** : un refresh qui
  échouait pour cause de réseau, de 5xx ou de 429 effaçait la session. Le
  mobile ne se déconnecte plus que si le serveur refuse le refresh token.
- **Mobile — Start ou End en échec laissait l'écran bloqué** : l'état de la
  session est désormais relu après une erreur (409), et non seulement après
  un succès.
- **`POST /ascents` acceptait n'importe quel `sessionId`** : la session doit
  désormais exister (404), appartenir à l'utilisateur (403) et être encore
  ouverte (409).
- **Rate limiting de l'authentification inopérant** : annoncé en 0.1.0, il ne
  protégeait rien — `@Throttle` était posé sur le service, que le throttler ne
  lit pas, et aucun `ThrottlerGuard` n'était enregistré. `register` est
  désormais limité à 3 requêtes/min et `login` à 5/min par IP ; `refresh` et
  `logout` en sont exclus.

## [0.1.0] — 2026-07-30

Première release depuis `main`, qui accusait 45 commits de retard. Elle couvre
le backend complet et le socle mobile : découverte, détail d'un bloc,
enregistrement d'ascensions, cycle de vie d'un projet, profil et bibliothèque.

Version **0.x** volontairement : le MVP n'est pas terminé (voir *Connu et
assumé*), et annoncer un 1.0.0 laisserait croire à une API stable.

### Backend — NestJS / Prisma / PostgreSQL

**Modules** — `auth`, `users`, `boulders`, `ascents`, `sessions`, `playlists`,
`grades`, `admin`.

**Authentification** — JWT + refresh tokens en base, rotation à chaque
rafraîchissement, `bcrypt`, throttling sur `register` et `login`. Les messages
d'erreur ne distinguent jamais « compte inconnu » de « mot de passe faux », pour
ne pas permettre d'énumérer les comptes.

**Règles métier appliquées côté serveur** — un client ne fait que les refléter :

- un flash n'est possible qu'au premier contact avec le bloc, et vaut
  exactement 1 essai (0 est refusé comme 5) ;
- un seul projet actif par bloc ; tant qu'il est ouvert, aucune nouvelle
  ascension n'est acceptée — il se termine par `PATCH` ;
- aucune transition ne mène à `FLASH` : c'est un fait de création, pas un état
  qu'on atteint ;
- grade ressenti obligatoire au premier envoi et pour clore un projet ;
- commentaire public réservé au premier envoi, unique par (utilisateur, bloc) ;
- une seule session active par utilisateur (`endedAt IS NULL`) ;
- seules les ascensions au statut `PROJECT` peuvent être supprimées.

**Tests** — 140 tests unitaires couvrant tous les services (Prisma mocké).

### Mobile — Expo SDK 55 / Expo Router / React Native 0.83

- **Auth** — inscription, connexion par email *ou* pseudo, rafraîchissement
  transparent des jetons, bootstrap au démarrage.
- **Explore** — liste paginée à défilement infini, recherche, filtres
  (cotation, angle, tags, créateur), chips de filtres actifs, titre repliable.
- **Détail d'un bloc** — visualisation des prises sur la board, statistiques,
  formulaire d'enregistrement, commentaires de la communauté.
- **Cycle de vie d'un projet** — sous-onglets *In Project* / *Sent* :
  enregistrer une séance de plus ou clore le projet.
- **Library** — projets en cours et playlists.
- **Profile** — profil, statistiques, déconnexion.
- **Navigation** — cinq onglets (Home, Explore, Session, Library, Profile),
  Session au centre.

### Corrections notables

- **Déconnexion toutes les 15 minutes** : le retry qui suivait un
  rafraîchissement repartait avec le jeton expiré, car le ref était alimenté par
  un effet — donc en retard d'un rendu.
- **Refresh token effacé aussitôt qu'émis** : la rotation était appliquée deux
  fois, la seconde supprimant le jeton fraîchement créé.
- **Fuite de données sur le profil public** : `GET /users/:username` renvoyait
  l'email et le rôle de n'importe quel compte à partir de son seul pseudo.
- **`RolesGuard`** rendait un 500 au lieu d'un refus lorsqu'aucun utilisateur
  n'était attaché à la requête.

### Connu et assumé — hors périmètre de cette version

- Pas de favoris sur les blocs (aucun modèle backend).
- `REPEAT` existe dans l'enum mais n'est ni exposé ni protégé.
- Pas d'écran de détail de playlist, ni de session, ni d'édition de profil.
- Pas de taux de flash ni d'ascensions récentes (aucun agrégat exposé).
- Pas de tests e2e : l'infrastructure demande une base de test dédiée.
- `GET /users/me/projects` et `GET /playlists/me` ne sont pas paginés.
