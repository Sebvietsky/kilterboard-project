# Matrice règle → tests de l'API

Tenue selon le protocole de `docs/notes/api-tests.md` (§7). Une ligne par règle. Mise à jour dans la PR qui change la règle ou ses tests.

Dernière passe complète : 2026-10-15, sur `feature/community-grade` (69394b6) et `chore/api-tests-audit`. 83 mutations (M = services, C = cotation, A = messages d'auth, D = DTO, F = correctifs de `fix/ascent-status-transitions`), toutes tuées, sauf M19 (seuil exact des 2 h). M03, M10 et M12 ont disparu avec la réécriture de leurs lignes (remplacées par F08, F01 et F07).

Abréviations :
- Sources : CdC = cahier des charges ; DEC = `DECISIONS.md` ; CL = `CLAUDE.md` > Règles métier ; code = commentaire de code seulement, règle à faire consigner.
- Porteurs : S = service ; D = DTO ; G = guard ; B = base.
- Specs : `asc` = `ascents.service.spec.ts`, `ses` = `sessions…`, `pl` = `playlists…`, `bo` = `boulders…`, `us` = `users…`, `au` = `auth.service…`, `tok` = `token.service…`, `cg` = `community-grade.spec.ts`, `fb` = `feedback…`, `*.dto` = spec de DTO du module.

## Ascensions

| Règle | Source | Porteur | Tests | Mutation | Manque |
| --- | --- | --- | --- | --- | --- |
| Brouillon : 404 au log, même pour son créateur | Seb 2026-11-18 | S | asc › create — accès au bloc | M06 tuée | — |
| Inclinaison obligatoire, sans défaut | DEC 10-15 | D + S | asc.dto › refuse un log sans inclinaison ; asc › inclinaison inconnue | D01 tuée | — |
| Règles par bloc ET par inclinaison | DEC 10-15 | S | asc › ne lit l'historique qu'à l'inclinaison demandée | M01 tuée | — |
| Flash seulement au premier contact | CdC, DEC | S | asc › rejette un flash sur un bloc… | M02 tuée (masquée avant 2ec45eb) | — |
| Flash = 1 essai | CdC | S | asc › rejette un flash annoncé en n essais | M07 tuée | — |
| Projet seulement au premier contact à cette inclinaison (donc un seul ouvert) | DEC, Seb 2026-10-15 (B9) | S | asc › rejette un second projet actif ; refuse un projet après un SENT/FLASH ; ouvre un projet avec les essais de sa première séance | F08 tuée | — (B9 corrigé) |
| Projet actif : pas de SENT par POST | CdC §4.2 | S | asc › rejette un SENT tant qu'un projet est actif | M08 tuée (masquée avant 2ec45eb) | — |
| Après un envoi : un second SENT est un repeat (statut REPEAT inutilisé dans le MVP) | Seb 2026-10-15 (B6) | S | asc › « ne l'exige plus quand une ascension existe » | — | — (REPEAT refusé en création par le DTO : asc.dto › refuse REPEAT, F11 tuée) |
| Grade ressenti obligatoire au premier envoi | CL | S | asc › exige un grade ressenti au premier % | M05 tuée | — |
| Note (étoiles) seulement au premier envoi, comme le grade ressenti | Seb 2026-10-15 (B10) | S | asc › create — note ; refuse une note sur… (update) | F09, F10 tuées | unicité en base : non garantie (pas d'index) |
| Grade ressenti refusé ailleurs | 3371a76 | S | asc › refuse un grade ressenti sur… (create et update) | M04, M11 tuées | un seul grade par grimpeur en base : e2e |
| Transitions PATCH : projet → SENT uniquement ; 400 si la cible n'est jamais valide, 409 si l'ascension n'est plus un projet | CdC §4.2, Seb 2026-10-15 | S | asc › transitions de statut ; refuse tout passage à FLASH | F01, F02, F04 tuées | — (B1, B2 corrigés) |
| Complétion : grade, `wasProject`, `sendDate` | CdC | S | asc › update | F07 tuée | — |
| Séance : essais additionnés côté serveur, ≥ 1 | DEC 07-30 | S + D | asc › additionne… ; asc.dto › refuse une séance de 0 essai | M13, D03, F03 tuées | — (B3 corrigé : 409) |
| Suppression seulement en PROJECT | CdC | S | asc › remove | M14 tuée | — |
| Propriété : update, remove, note | — | S | asc › rejette… d'un autre utilisateur (403) | M09, M17 tuées | — |
| Mes ascensions = les miennes | implicite | S | asc › lecture de mes ascensions | M18 tuée | — |
| Mes ascensions : cotation effective à l'inclinaison de l'ascension | DEC 10-15 | S | asc › lit la cotation à l'inclinaison de l'ascension | M49 tuée (2026-10-21) | — |
| Rattachement : absent, `null`, id | DEC 07-31 | D + S | asc › transmet sessionId tel quel ; asc.dto › sessionId | D02 tuée | — |
| Passage écrit au log, à la séance, à la complétion ; rien sur une note | DEC 10-09 | S | asc › passage dans la session ; update | — | écriture imbriquée atomique : e2e |
| Commentaire public seulement au premier envoi à cette inclinaison (celui qui porte le vote) | CL, Seb 2026-10-15 | S | asc › createNote ; sur un envoi qui n'est pas le premier | M15, F05 tuées | — (B7 corrigé) |
| Une note publique par user, bloc et inclinaison | DEC 10-15 | S | asc › refuse une seconde note publique… | M16 tuée | concurrence : e2e |
| Note : non vide, ≤ 2000 caractères, visibilité connue | code | D | asc.dto › CreateNoteDto | D04 tuée | — |

## Cotation communautaire (étape 2)

| Règle | Source | Porteur | Tests | Mutation | Manque |
| --- | --- | --- | --- | --- | --- |
| Médiane basse, résistante aux aberrants | DEC, note boulder-angle | S | cg › medianGrade | C01 tuée | — |
| Cotation de départ (créateur à son inclinaison, Kilter pour un bloc importé) sous 5 votes, médiane à partir de 5 | DEC 11-06 | S | cg › effectiveGrade — avec une cotation de départ ; recomputeAngleGrade › garde la cotation de départ sous le seuil, passe à la médiane au seuil | C02, C03 tuées ; G01 tuée (2026-11-06) | — |
| Sans cotation de départ : rien sans vote, médiane dès le premier | DEC | S | cg › effectiveGrade — sans cotation de départ | C06 tuée | — |
| La cotation de départ est celle de l'inclinaison recalculée, et un recalcul sans vote ne l'efface pas | DEC 11-06 | S | cg › lit la cotation de départ de cette inclinaison ; garde la cotation de départ sans vote | G04 tuée (2026-11-06) | — |
| « Estimée » : 1 à 4 votes sans cotation de départ | DEC 11-06 | S | cg › isEstimatedGrade ; bo › findOne | C04, C15 tuées ; G02, G03 tuées (2026-11-06) | — |
| Seuls les envois à cette inclinaison votent | DEC | S | cg › ne compte que les grades ressentis d'envois… | C05, C09 tuées | — |
| Nombre de votes stocké | DEC | S | cg › écrit la médiane et le nombre de votes | C08 tuée | — |
| Verrou de ligne avant la lecture des votes | 3456556 | S | cg › verrouille la ligne avant de lire | C07 tuée | sérialisation réelle : e2e |
| Recalcul au premier envoi et à la complétion, jamais ailleurs | DEC | S | asc › vote pour la cotation | C10, C13 tuées | — (un envoi ne peut plus être retiré) |
| Ascension et recalcul dans la même transaction | 3456556 | S | asc › écrit l'ascension par le client de la transaction ; identité de `tx` | C11, C12, C14 tuées (C11 et C14 survivaient avant 2ec45eb) | atomicité : e2e |
| Une ligne `boulder_angles` par bloc et par inclinaison | 88e3d56 | B | — | — | e2e (clés composées) |

## Sessions

| Règle | Source | Porteur | Tests | Mutation | Manque |
| --- | --- | --- | --- | --- | --- |
| Une seule session active | CL | S + B | ses › refuse une seconde session ; remontée de la P2002 | M20, M26 tuées | index partiel : e2e |
| Fermeture paresseuse après 2 h, datée de la dernière activité | DEC 10-09 | S | ses › getActiveSession ; startSession | M21, M22 tuées | seuil exact : M19 survit (impact faible) |
| `resolveSessionId` : 404, 403, 409, `null` | DEC 07-31 | S | ses › resolveSessionId | M23, M24 tuées | — |
| End : 409 si terminée, 403 pour un autre, End tardif daté | DEC 10-09 | S | ses › endSession | M25 tuée | — |
| `GET /sessions/:id` : 403 pour un autre | DEC 10-12 | S | ses › getSession | M28 tuée | — |
| Historique = les miennes | implicite | S | ses › getMySessions | M27 tuée | — |

## Auth et utilisateurs

| Règle | Source | Porteur | Tests | Mutation | Manque |
| --- | --- | --- | --- | --- | --- |
| Mot de passe hashé | CdC | S | au › hache le mot de passe | — | — |
| Mot de passe 12–32 caractères, 4 classes ; username 3–20, `[a-zA-Z0-9_-]` | code | D | auth.dto › RegisterDto | D05, D09 tuées | — |
| Inconnu et mauvais mot de passe : même message | code | S | au › donne le même message… | M33, A01 tuées | — |
| Inscription refusée sans nommer le champ | code | S | au › ne nomme ni l'email ni le username | A02 tuée | — |
| Un refresh token par appareil, ménage des expirés seulement | DEC 10-12 | S | tok › generateTokens — connexion | M29 tuée | 2 appareils : e2e |
| Grâce de 60 s, sans rallonger un token | DEC 10-12 | S | tok › generateTokens — refresh | M30 tuée | — |
| Refresh expiré refusé ; token présenté transmis | DEC 10-12 | S | au › refreshToken | M32, M34 tuées | — |
| Logout : seulement ses tokens, seulement celui envoyé, token obligatoire | DEC 10-12, Seb 2026-10-15 (B8) | S + D | tok › deleteRefreshToken ; au › logoutUser ; auth.dto › LogoutDto | M31, F14, F15 tuées | « tous les appareils » : route explicite à créer |
| Rate limiting de l'auth | DEC 09-29 | G | — | — | e2e |
| `getMe` : 401 si le token ne désigne aucun compte | DEC 07-30 | S | us › rend 401… | — | — |
| Profil public sans email, rôle ni hash | DEC 07-30 | S | us › n'expose ni l'email, ni le rôle, ni le hash | M44 tuée | — |
| Profil privé : 403, sauf pour soi | code | S | us › getPublicProfile | M45 tuée | — |
| Pas de suivi de soi-même ni en double | code | S | us › follow | M46 tuée | — |
| Compteur de blocs du profil (le sien et celui des autres) : brouillons exclus | Seb 2026-12-09 | S | us › le compteur de blocs ignore les brouillons (getMe, getPublicProfile) | E08 tuée (2026-12-09) | — |
| Projets = ascensions PROJECT de l'utilisateur | code | S | us › getMyProjects | M47 tuée | — |

## Catalogue, favoris, playlists, admin

| Règle | Source | Porteur | Tests | Mutation | Manque |
| --- | --- | --- | --- | --- | --- |
| Catalogue et détail : publics et publiés seulement | code | S | bo › findAll, findOne | — | — |
| Explore toujours à une inclinaison, un bloc n'y apparaît que s'il y est coté | DEC 10-15, 11-06 | D + S | boulders.dto › exige une inclinaison ; bo › ne garde que les blocs cotés à l'inclinaison demandée | E01, E05 tuées (2026-11-06) | — |
| Carte d'Explore : cotation, ascensions et note de l'inclinaison demandée ; filtre de cotation à cette inclinaison | DEC 11-06 | S | bo › projette le bloc à l'inclinaison demandée ; ne moyenne que les notes données à l'inclinaison demandée ; filtre sur la cotation à l'inclinaison | E03, E04 tuées (2026-11-06) | — |
| Statistiques Kilter à part des nôtres, à l'inclinaison de la carte ; détail : par inclinaison, et celles de la référence au premier niveau | DEC 11-06 | S | bo › donne les statistiques Kilter de l'inclinaison, à part des nôtres ; renvoie null sans statistiques Kilter ; donne au premier niveau les statistiques Kilter de l'inclinaison de référence ; findOne › angleGrades | K01, K02, K03 tuées (2026-11-06 ; K03 survivait avant le test à 45°) | — |
| Tri d'Explore : popularité Kilter à l'inclinaison, puis nos ascensions, ordre stable | DEC 11-06 | S + B | bo › trie par popularité Kilter, puis par nos ascensions | E02 tuée (2026-11-06) | pagination réelle sans saut : e2e |
| Bloc importé : le setter Kilter est exposé (`setterName`) et le filtre « creator » le cherche aussi | DEC 11-06 | S | bo › donne le setter Kilter d'un bloc importé ; cherche le nom et le créateur (compte ou setter Kilter) | S01, S02 tuées (2026-11-06) | — |
| Commentaires : publics seulement | CdC | S | bo › findComments | M38 tuée | `/comments` d'un bloc privé non vérifié (faible) |
| Bornes de pagination, tag seul en tableau | code | D | boulders.dto › FilterBoulderDto | D06, D07 tuées | — |
| Like idempotent, par inclinaison, sur bloc visible | DEC 10-14, 10-15 | S + D + B | bo › like, unlike, isLiked ; boulders.dto › AngleQueryDto | M35, M36 tuées | unicité en base : e2e |
| Mes likes : les miens, à l'inclinaison du like, cotation effective | DEC 10-15 | S | bo › findMyLikes | M37 tuée | — |
| Mes brouillons : les miens, du dernier modifié au plus ancien | Seb 2026-11-23 | S | bo › findMyDrafts — ne lit que mes brouillons ; trie du dernier modifié au plus ancien | R01 tuée (2026-11-23) | route `drafts` déclarée avant `:id` : e2e |
| Détail d'un brouillon : 404 sur celui d'un autre (B4) et sur un bloc publié ; prises par id, forme du PATCH | Seb 2026-11-23 | S | bo › findMyDraft — ne cherche que parmi mes brouillons ; renvoie les prises par id | R02 tuée (2026-11-23) | — |
| Publication réservée au créateur du brouillon (404 pour les autres, B4) | Seb 2026-11-18 | S | bo › publishBoulder — renvoie 404 sur le brouillon d'un autre | P01 tuée (2026-11-18) | — |
| Publication : DRAFT → PUBLIC sans retour, 409 si déjà publié, même entre la lecture et l'écriture | Seb 2026-11-18 | S | bo › renvoie 409 sur un bloc déjà publié ; si le bloc a été publié entre-temps | P03, P04 tuées (2026-11-18) | concurrence réelle : e2e |
| Publication : au moins un START et un FINISH | Seb 2026-11-18 | S | bo › refuse un bloc sans START / sans FINISH | P02 tuée (2026-11-18) | — |
| Création : un bloc naît brouillon ; nom, inclinaison, cotation et au moins une prise obligatoires ; START et FINISH pas exigés | Seb 2026-11-18 | D + S + B | boulders.dto › CreateBoulderDto ; bo › createDraft — crée un brouillon, sans statut explicite | — | défaut `DRAFT` de la colonne : e2e |
| Création : une prise n'a qu'un rôle (doublon refusé en 400) | CL | D + B | boulders.dto › refuse la même prise deux fois | N01 tuée (2026-11-18) | — |
| Création et modification : au plus 45 prises par bloc | Seb 2026-11-23 | D | boulders.dto › accepte 45 prises ; refuse 46 prises (création et modification) | L01 (44), L02 (46) tuées (2026-11-23) | — |
| Création et modification : au plus 2 START et 2 FINISH | Seb 2026-11-23 | S | bo › createDraft — refuse un troisième START, FINISH ; accepte 2 départs et 2 fins ; updateDraft — refuse un troisième FINISH | E01 tuée (2026-11-23) | — |
| Tags d'un brouillon : 3 au plus, distincts, slugs connus ; remplacés à la modification | DEC 10-12, Seb 2026-11-23 | D + S | boulders.dto › accepte 3 tags ; refuse 4 tags, le même tag deux fois ; bo › enregistre les tags par leur id ; refuse un tag inconnu ; remplace tous les tags du bloc | E02, E05 tuées (2026-11-23) | — |
| Suppression : brouillon seulement (409 sinon), 404 sur celui d'un autre (B4), écriture conditionnée au statut | Seb 2026-11-23 | S | bo › deleteDraft | E03, E04 tuées (2026-11-23) | cascades (prises, inclinaisons, tags, playlists) : e2e |
| Mes blocs (`GET /users/me/boulders`) : publiés seulement, à leur inclinaison de création, paginés | Seb 2026-11-23 | S | us › getMyBoulders | E06, E07 tuées (2026-11-23) | route `me/boulders` déclarée avant `:username` : e2e |
| Création : prises connues et d'un seul layout, dont se déduit le layout du bloc | Seb 2026-11-18 | S | bo › déduit le layout des prises ; refuse des prises de deux layouts ; refuse une prise inconnue | N02 tuée (2026-11-18) | — |
| Création : une ligne `boulder_angles` par inclinaison, cotation de départ seulement à celle du créateur | DEC 10-15, 11-06 | S | bo › crée toutes les inclinaisons, cotées seulement à celle du créateur | N03 tuée (2026-11-18) | atomicité de la transaction : e2e |
| Modification : brouillon seulement (409 sinon), 404 sur celui d'un autre (B4) | Seb 2026-11-18 | S | bo › updateDraft — renvoie 404 sur le brouillon d'un autre ; renvoie 409 sur un bloc publié | U01, U02 tuées (2026-11-18) | — |
| Modification : inclinaison fixée à la création | Seb 2026-11-18 | D | absente de `UpdateBoulderDto` | — | refus d'un `angleDegrees` (`forbidNonWhitelisted`) : e2e |
| Modification : la cotation se reporte sur la ligne de l'inclinaison du créateur (cotation de départ et effective) | Seb 2026-11-18 | S | bo › reporte la cotation sur la ligne de l'inclinaison du créateur | U04 tuée (2026-11-18) | — |
| Modification : les prises remplacent les anciennes, du layout du bloc | Seb 2026-11-18 | D + S | bo › remplace toutes les prises du bloc ; refuse une prise d'un autre layout ; boulders.dto › UpdateBoulderDto | U03 tuée (2026-11-18) | — |
| Playlist privée visible du seul propriétaire | DEC 10-12 | S | pl › findOne | M42 tuée | — |
| Écritures réservées au propriétaire | DEC 10-12 | S | pl › propriété | M43 tuée | — |
| Entrée = bloc + inclinaison, doublon 409 | DEC 10-15 | S + D + B | pl › addBoulder ; playlists.dto › AddBoulderDto | M41, D08 tuées | unicité en base : e2e |
| Mes playlists = les miennes | implicite | S | pl › ne lit que les playlists de l'utilisateur | M40 tuée | — |
| Brouillon : n'existe que pour son créateur (404 pour les autres) ; ajout en playlist | Seb 2026-10-15 (B4) | S | pl › rejette en 404 le brouillon d'un autre ; accepte le brouillon de son créateur | F12, F13 tuées | — (like et log refusés au créateur sur son brouillon : règle, Seb 2026-11-18) |
| Nom de playlist non vide | code | D | playlists.dto › CreatePlaylistDto, UpdatePlaylistDto | F06 tuée | — (B5 corrigé) |
| `/admin` réservé aux ADMIN | CdC | G | roles.guard.spec | M48 tuée | `@Roles` sur le contrôleur : e2e |
| Tri admin par liste blanche | code | S | admin.service.spec, pagination.utils.spec | — | — |
| Taille de board : seulement les prises de son cadre (celles qui ont une LED à cette taille), chacune avec sa position LED ; 404 sinon | DEC 10-20 (choix B) | S + B | boards › findSize | H01 (`ledPosition` faux), H02 (404 retiré) tuées, 2026-11-05 | une LED par prise et par taille en base (`UNIQUE(size_id, position)`) : e2e |

## Retours des grimpeurs (bugs et idées)

| Règle | Source | Porteur | Tests | Mutation | Manque |
| --- | --- | --- | --- | --- | --- |
| Retour rattaché au compte du token, jamais à un auteur du corps | Seb 2026-12-09 | S | fb › rattache le rapport à l’utilisateur du token | G01 tuée (2026-12-09) | — |
| Sorte du retour (BUG ou IDEA) obligatoire et enregistrée | Seb 2026-12-09 | D + S | feedback.dto › refuse un retour sans sorte… ; fb › enregistre la sorte du retour | G06, G07 tuées (2026-12-09) | — |
| Échec sans réponse enregistré avec un statut null | Seb 2026-12-09 | S | fb › enregistre un échec sans réponse avec un statut null | G02 tuée (2026-12-09) | — |
| Message obligatoire (espaces seuls refusés), 2 000 caractères au plus ; 5 écrans et 5 erreurs au plus, erreurs bien formées | Seb 2026-12-09 | D | feedback.dto › CreateFeedbackDto | G03, G04, G05 tuées (2026-12-09) | — |
| 5 retours par minute | Seb 2026-12-09 | G | — | — | e2e |

## Dette e2e

Deux `POST PROJECT` simultanés : aucun index n'interdit deux projets ouverts sur le même bloc à la même inclinaison. Index et contraintes (sessions actives, grade ressenti unique, likes, entrées de playlist, clés composées `boulder_angles`), transactions (ascension + passage + recalcul), verrou `FOR UPDATE` sous concurrence, `ValidationPipe` réel (`forbidNonWhitelisted`), `@Roles` sur `AdminController`, `PrismaExceptionFilter`, throttling, refresh à deux appareils, cascades de `deleteBoulder`.
