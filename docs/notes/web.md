# Version web (Bluefy sur iPhone, Chrome sur Android)

Décidée le 2026-12-14 : c'est ainsi que les amis de Seb utilisent Beta.

## Pourquoi le web

- iPhone : distribuer une app native exige le compte Apple Developer (99 $/an), refusé par Seb. SideStore (signature gratuite, renouvelée tous les 7 jours) essayé le 2026-12-14 et abandonné : LocalDevVPN et StosVPN retirés de l'App Store, connexion Apple refusée (HTTP 401), VPN WireGuard non reconnu.
- Safari n'implémente pas Web Bluetooth. Le navigateur **Bluefy** (App Store, gratuit) l'implémente : la board s'allume depuis une page web (essai validé le 2026-12-14, `spikes/bluefy-ble/`).
- Android : Chrome implémente Web Bluetooth. L'`.apk` a été abandonné (une seule version à maintenir, pas de fichier à renvoyer à chaque mise à jour).

## Adresse et publication

- https://sebastienfabie.fr/kilterboard-project/ (GitHub Pages du dépôt, sous le domaine du site de Seb). Page d'essai Bluetooth : `/ble-test/`.
- Publication : `.github/workflows/deploy-web.yml`, à chaque push sur `main`, ou à la main (Actions → Deploy web → Run workflow). Construit avec la variable du dépôt `EXPO_PUBLIC_API_URL`, puis remplace la branche `gh-pages`.
- `experiments.baseUrl` (`/kilterboard-project`) dans `app.json` : le site n'est pas à la racine du domaine. Sans effet en natif.
- `404.html` = `index.html` : GitHub Pages n'a pas de réécriture d'URL ; un lien profond ou un rechargement reçoit l'app avec un statut 404, et le navigateur l'affiche normalement.
- CORS : `ALLOWED_ORIGIN=https://sebastienfabie.fr` sur Railway. Sans cette variable, l'API refusait tout preflight (404).

## Ce qui diffère du natif

Fichiers `.web.ts`, choisis par Metro sur le web à la place du fichier natif du même nom :

- `lib/auth/storage.web.ts` : refresh token dans `localStorage` (expo-secure-store n'existe pas sur le web). Lisible par un script injecté (XSS) : accepté tant que l'app est privée. Cible si elle devient publique : API sur un sous-domaine du site, cookie `httpOnly`, protection CSRF (un cookie entre `railway.app` et `sebastienfabie.fr` serait bloqué par Safari).
- `lib/board/bleConnection.web.ts` : Web Bluetooth. Pas de scan : `scan` ouvre le sélecteur du navigateur, qui renvoie la board choisie. Le sélecteur exige un geste de l'utilisateur : le store appelle `scan` dès le tap, sans `await` avant.
- `lib/board/lazyBleManager.web.ts` : manager vide, jamais utilisé.

Mise en page :

- Sur le web, l'app tient dans une colonne de `layout.maxAppWidth` (480), centrée (`app/_layout.tsx`).
- `BoulderPager` mesure sa largeur au lieu de prendre celle de la fenêtre. Le web n'émet pas `onMomentumScrollEnd` : la page active change quand le défilement s'aligne pile sur une page.
- Onglets : libellé forcé sous l'icône (`tabBarLabelPosition`) ; sur écran large, React Navigation le mettait à côté et la pill débordait dessus.

## À vérifier (essai en salle)

- Connexion, ampoule, mode « suivre » et swipe dans Bluefy.
- Reconnexion après une coupure : `getDevices()` dans Bluefy, ou sélecteur à chaque fois ?
- Session conservée après fermeture de Bluefy.
