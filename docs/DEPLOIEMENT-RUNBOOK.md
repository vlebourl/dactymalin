# Runbook de déploiement

Tout est en place. Ce document sert le jour où quelque chose cloche.

## En une phrase

Publier une **release GitHub** dont le tag a la forme `v1.2.3` déclenche le
déploiement, **sans webhook** (depuis le 5 décembre 2026). Une fusion sur
`main` ne déploie plus rien : on fusionne autant de PR qu'on veut, et la mise
en production part quand la release est publiée.

Un service de déploiement, hors de ce dépôt, lit toutes les trois minutes les
releases publiques du dépôt. Il prend la plus récente (ni brouillon, ni
préversion), vérifie que le workflow `Vérifications` (types, tests, e2e,
build, image) est vert sur son commit après un push sur `main`, puis appelle
l'API Coolify. Coolify télécharge alors l'image de ce commit et remplace le
conteneur ; celui-ci sauvegarde la base, migre, puis démarre.

**L'image n'est pas construite sur la machine de Coolify.** Le workflow
`Vérifications` la construit depuis le `Dockerfile` de la racine à chaque
commit de `main` et la publie sous `ghcr.io/vlebourl/dactymalin:<SHA>`. Coolify
« construit » `deploy/Dockerfile`, qui ne contient qu'un `FROM` vers cette
image. Construire sur la machine qui sert le site le ralentissait pendant tout
le déploiement (5 décembre 2026). Deux réglages de l'application Coolify en
dépendent : l'emplacement du Dockerfile (`/deploy/Dockerfile`) et « Include
Source Commit in Build », qui passe le SHA à ce `FROM`. Pour revenir à la
construction sur place : vider l'emplacement du Dockerfile.

La release doit donc désigner un commit qui a été la tête de `main` : le
commit de fusion d'une PR convient. Pour changer de commit, publier une
nouvelle release ; un tag déplacé n'est pas relu.

Un webhook GitHub → Coolify a été essayé et abandonné : Coolify est derrière
Cloudflare, qui répond « Just a moment… » (403) aux POST de GitHub. Le service
appelle Coolify depuis l'intérieur du réseau — aucune connexion entrante,
donc rien à traverser.

## Les coordonnées

| Quoi | Où |
|---|---|
| Dépôt | `https://github.com/vlebourl/dactymalin` (public) |
| Clone par Coolify | `https://github.com/vlebourl/dactymalin.git`, dépôt public, aucune clé |
| Hôte Coolify | `ssh lyra@coolify`, API sur `localhost:8000/api/v1`. Son adresse LAN n'est pas écrite ici : le dépôt est public (#140) |
| Application | `typing-app`, projet `tape-avec-moi` (noms Coolify, pas renommés). UUID dans le secret GitHub `COOLIFY_APP_UUID`, et dans `COOLIFY_APP_UUID` en local pour `npm run deploy` |
| Déclencheur | Une release GitHub publiée, tag `v1.2.3`. Le service de déploiement vit hors de ce dépôt ; `.github/workflows/deploy.yml` ne fait que suivre le verdict des vérifications de `main` |
| Base | `typing-app-db`, PostgreSQL 17 (UUID lisible dans Coolify) |
| Sauvegarde planifiée | tous les jours à 03:00 (UUID lisible dans Coolify) |
| Port hôte | **3003** → 3000 dans le conteneur |
| Domaine | `dacty.tiarkaerell.com`, **seul domaine vivant** : `BETTER_AUTH_URL`, `FRONTEND_URL`, retour de Google, cookie de session. Publié par **Nginx Proxy Manager** vers le port 3003 de l'hôte Coolify. `typing.tiarkaerell.com` est **abandonné** — son TLS ne répond plus (525 Cloudflare) et il ne figure plus dans `FRONTEND_URL` : un domaine mort dans les origines de confiance est une porte ouverte sur rien (#66) |
| Jetons API | fichiers `root` sur l'hôte : `/root/.coolify-claude-token`, `/root/.typing-app-coolify-token` |

## Vérifier que tout va bien

```sh
curl -s https://dacty.tiarkaerell.com/api/health
# ou, sans passer par le proxy : ssh lyra@coolify curl -s http://localhost:3003/api/health
# {"ok":true,"status":"healthy","version":"0.1.0","commit":"c03a379",
#  "demarre":"2026-08-31T15:45:10.412Z","db":"ok"}
```

`db: "ok"` = la base répond. `db: "absente"` = l'application tourne sans
`DATABASE_URL` : les comptes sont indisponibles, mais l'app reste jouable.

**Savoir si un déploiement a pris** : `commit` vient de `SOURCE_COMMIT`, que
Coolify pose dans l'environnement du conteneur au démarrage, et `demarre` est
l'instant de démarrage du processus — c'est lui qui change même quand on
reconstruit deux fois le même code. La même ligne s'affiche en pied de l'écran
des réglages, pour l'adulte qui a l'appareil sous les yeux.

L'image est construite dans la CI, avant que Coolify n'intervienne : elle ne
peut pas porter le SHA que Coolify déploie, et toute date inscrite dans
l'image serait figée par le cache de couches. D'où la lecture à
l'exécution : un identifiant qui a l'air juste en mentant serait pire que le
`0.1.0` d'avant (#105).

## Déployer

Mettre d'abord la version de `package.json` au numéro de la release (c'est
elle que `/api/health` affiche), par une PR :

```sh
npm version 1.2.3 --no-git-tag-version
```

Puis publier la release :

```sh
gh release create v1.2.3 --target main --generate-notes
```

`npm run deploy` reste utile pour redéployer sans release, ou quand on veut
le verdict et les logs sous les yeux :

```sh
npm run deploy      # scripts/deployer.sh : déclenche, attend, montre les logs si ça casse
```

## Revenir en arrière

Coolify garde les révisions précédentes : dans l'interface, application
`typing-app` → onglet des déploiements → « Redeploy » sur la dernière révision
saine. Le conteneur en cours n'est remplacé qu'une fois le nouveau démarré.

## Les pièges déjà rencontrés

| Symptôme | Cause | Correctif |
|---|---|---|
| `ssh: Could not resolve hostname ssh` | Coolify n'accepte pas `ssh://` : il coupe l'URL au premier `:` | écrire `git@hôte:port/chemin.git` |
| `vite: not found` au build | Coolify injecte `NODE_ENV=production` dès le build, `npm ci` saute les devDependencies | `ENV NODE_ENV=development` + `npm ci --include=dev` dans l'étage de build |
| Le conteneur démarre puis meurt | pas de sauvegarde planifiée ACTIVE sur la base | l'activer dans Coolify — c'est volontaire : pas de sauvegarde, pas de migration |
| `Invalid origin` en développement | Vite sert sur `:3000` et proxifie vers `:3001` | déjà traité : les origines locales sont déclarées de confiance hors production |
| `Démarrage refusé : fetch failed` en boucle | `host.docker.internal` ne résout pas dans un conteneur sous Linux | `COOLIFY_WEBHOOK_URL` pointe sur l'adresse LAN de l'hôte Coolify, port 8000, chemin `/api/v1/deploy` |
| Un push ne déclenche rien | le runner `homelab-runner` est hors ligne | `sudo systemctl status actions.runner.vlebourl-dactymalin.homelab-runner` sur l'hôte Coolify |
| Webhook GitHub renvoyant 403 | Cloudflare défie les POST de GitHub (« Just a moment… ») | ne pas utiliser de webhook : le runner appelle Coolify en localhost |
| Le bouton Google est absent en production | une seule des deux variables du fournisseur est posée, ou aucune | vérifier `GET /api/config` ; poser `GOOGLE_CLIENT_ID` **et** `GOOGLE_CLIENT_SECRET` dans Coolify, puis redéployer |
| 403 `Invalid origin` sur la connexion ET la création de compte | le domaine ouvert par le parent n'est pas dans `FRONTEND_URL` | ajouter l'origine à `FRONTEND_URL` (liste séparée par des virgules), redéployer. Diagnostic : le corps de la réponse dit `{"code":"INVALID_ORIGIN"}` — et un `curl` ne le reproduit PAS, Better Auth ne vérifiant l'origine que si la requête porte un cookie |
| L’exercice « Passé, présent ou futur ? » est absent du menu Grammaire | ce compte n'a pas enregistré de clé Anthropic : aucune clé ne se pose dans Coolify, elle se saisit **par compte** dans l'espace parent (« Mode grammaire »), vérifiée puis stockée chiffrée avec `BETTER_AUTH_SECRET` | vérifier `GET /api/grammaire/etat` (connecté) ; saisir la clé dans l'espace parent. Recommander au parent de fixer une limite de dépense dans la console Anthropic. Changer `BETTER_AUTH_SECRET` rend les clés enregistrées illisibles : chaque parent la ressaisit |
| Google répond `redirect_uri_mismatch` | l'URI déclarée dans la console Google diffère du chemin réel | déclarer `https://dacty.tiarkaerell.com/api/auth/callback/google` — le chemin vient de `basePath: '/api/auth'` |
| Un appareil de la famille sert une VIEILLE version | le service worker (`public/sw.js`) garde la coquille de l'application sur la machine | il est en RÉSEAU D'ABORD : un rechargement en ligne suffit. S'il faut forcer, changer le nom `CACHE` dans `sw.js` — l'activation efface alors tous les caches d'avant |

## La voix de la dictée

Piper et sa voix sont dans l'image. Les sons synthétisés sont gardés dans
`/var/cache/voix` (`VOIX_CACHE`), où Coolify monte le volume persistant
`voix-piper` : un mot n'est synthétisé qu'une fois, déploiements compris.
Sans ce volume, ou s'il n'est pas inscriptible, la voix marche quand même : les
sons vont dans le dossier temporaire du conteneur et sont refaits après chaque
déploiement (le journal de démarrage le dit). Supprimer le volume ne perd rien
d'irremplaçable.

## Le service worker

Depuis #3, l'application démarre sans réseau : `public/sw.js` garde sa coquille
(document, scripts, styles, polices) sur la machine de la famille.

- Il est en **réseau d'abord** : en ligne, on a toujours la dernière version
  déployée ; hors ligne, la dernière connue. Un déploiement n'exige donc aucune
  manœuvre côté famille.
- Il ne garde **jamais `/api`**. Une session, une progression ou une liste
  resservie depuis un cache serait une réponse périmée présentée comme fraîche.
  Toute route de données doit donc rester sous le préfixe `/api/`, sinon elle
  deviendrait cachable sans que personne le remarque.
- Le cache **enfle lentement** : chaque déploiement ajoute ses fichiers au nom
  haché sans retirer les précédents. Le ménage se fait en changeant le nom
  `CACHE` dans `sw.js`, ce qui efface tous les caches antérieurs à l'activation.

## Google SSO — la vérification qui ne s'automatise pas

Le parcours Google ne se teste pas en machine : un faux serveur OAuth
vérifierait surtout notre capacité à écrire un serveur OAuth. Ce qui casse en
pratique — clé, secret, URI de redirection — ne se voit que sur le vrai Google.
**Après chaque déploiement qui touche à l'authentification**, dérouler ceci et
cocher :

| # | Geste | Attendu |
|---|---|---|
| 1 | Ouvrir `https://dacty.tiarkaerell.com` en navigation privée | l'écran de connexion, avec le bouton « Continuer avec Google » |
| 2 | Cliquer le bouton | redirection vers `accounts.google.com`, pas une page d'erreur |
| 3 | Choisir un compte Google | retour sur `dacty.tiarkaerell.com`, connecté |
| 4 | Créer un enfant, jouer un bloc | la progression est bien enregistrée |
| 5 | Se déconnecter, créer un compte par ADRESSE avec l'adresse de ton compte Google, s'en déconnecter, puis cliquer « Continuer avec Google » | **refus explicite** : retour au portail avec « Cette adresse a déjà un compte avec mot de passe… rattachez Google depuis l'espace parent ». C'est le comportement VOULU (#7) |
| 6 | Se reconnecter par mot de passe, ouvrir l'espace parent, « Rattacher Google » | départ vers Google, retour connecté, et la ligne Google passe à « rattaché » (#32) |
| 7 | Se déconnecter, puis « Continuer avec Google » | on entre dans le MÊME compte : mêmes enfants, mêmes listes |

**Si le bouton n'apparaît pas** : les deux variables `GOOGLE_CLIENT_ID` et
`GOOGLE_CLIENT_SECRET` ne sont pas toutes les deux posées dans Coolify.
`GET /api/config` répond `{"google":false}` — c'est le diagnostic le plus court.

**Attendu, pas un défaut** : un compte Google et un compte mot de passe de même
adresse ne coexistent pas, et ne se rejoignent pas TOUT SEULS. Le rattachement
se demande depuis l'espace parent, une fois connecté (#32) — c'est ce « une fois
connecté » qui empêche un inconnu d'attirer à lui le titulaire d'une adresse
qu'il ne possède pas.

**À ne jamais « simplifier »** : `accountLinking.requireLocalEmailVerified` doit
rester à sa valeur par défaut (`true`). C'est lui, et lui seul, qui ferme la
liaison automatique — nos comptes mot de passe ont `emailVerified = false`. Le
poser à `false` rouvrirait la prise de compte. Un test le verrouille
(`server/src/__tests__/liaison.test.ts`).

**Si Google répond `redirect_uri_mismatch`** : l'URI déclarée dans la console
ne correspond pas au chemin réel, qui est
`https://dacty.tiarkaerell.com/api/auth/callback/google`. Il vient de la base
de montage de Better Auth (`basePath: '/api/auth'`) ; une lettre de travers
suffit.

## Ce qui protège les données

1. **Avant chaque migration**, le conteneur déclenche une sauvegarde Coolify et
   attend son succès. Échec, absence de sauvegarde planifiée, ou temps dépassé :
   le démarrage est refusé et la migration n'est pas appliquée. **Le site, lui,
   tombe** : l'application publie un port fixe sur l'hôte, donc Coolify arrête
   l'ancien conteneur avant de démarrer le nouveau (pas de déploiement sans
   coupure). Si le nouveau conteneur ne démarre pas, le site répond 502 jusqu'à
   ce qu'une révision saine soit redéployée. Pour rétablir vite : dans Coolify,
   fixer `git_commit_sha` sur le dernier commit sain, redéployer, puis remettre
   `HEAD` une fois la cause corrigée. Chaque déploiement normal provoque aussi
   une coupure de quelques secondes (502 bref), acceptée.
   Constat du 21 novembre 2026 : le jeton `COOLIFY_API_TOKEN` révoqué a bloqué
   la sauvegarde ; le site a renvoyé 502 jusqu'au retour à la révision
   précédente.
2. Les migrations sont appliquées par `drizzle-kit migrate`, jamais par un
   `push --force`.
3. Le workflow `Vérifications` (types, tests unitaires, tests serveur, e2e,
   build) tourne sur chaque PR et sur `main`. **Le déploiement n'est déclenché
   qu'après son verdict vert** : une release sur un commit rouge n'atteint pas
   la production
   (et une issue d'alerte s'ouvre automatiquement si `main` reste rouge).
