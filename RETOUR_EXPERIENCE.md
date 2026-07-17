# Retour d'expérience — Départs IDF

Ce document résume comment le projet a été construit et surtout débogué, pour quelqu'un qui repartirait sur une base similaire (TanStack Start + API temps réel externe). L'objectif n'est pas de raconter "tout s'est bien passé", mais de documenter honnêtement les galères rencontrées, parce que ce sont elles qui coûtent le plus de temps sur ce genre de stack.

## Le projet en une phrase

Un tableau d'affichage de gare (façon panneau SNCF) pour un arrêt Île-de-France Mobilités, en PWA, avec un mode plein écran pour affichage sur borne. Techniquement : React 19 + TanStack Start (SSR) + TanStack Query pour le temps réel + Tailwind.

## Choix techniques et pourquoi

**TanStack Start plutôt qu'un simple SPA Vite.** Le SSR apporte un premier rendu utile même avant hydratation (utile pour un mode "borne" qui reste souvent affiché), et le routing par fichiers simplifie l'ajout de la route `/screen`. Avec le recul, pour une app aussi petite (2 routes, pas de logique serveur métier), un SPA classique aurait évité une bonne partie des galères de dépendances décrites plus bas — c'est un vrai compromis à peser selon la taille du projet.

**TanStack Query pour le fetch plutôt qu'un `useEffect` + `useState` maison.** Le refetch automatique toutes les 30 s, le retry avec backoff exponentiel et les états `isLoading`/`isError` prêts à l'emploi évitent de réinventer une petite machine à états à la main.

**Le stop/line à afficher en variables d'environnement (`VITE_STOP_ID`, `VITE_LINE_ID`)** plutôt qu'en dur dans le code, pour que le même projet serve n'importe quel arrêt sans toucher au code source — juste au `.env`.

**Design mobile-first mais sans sacrifier le desktop** : les composants partent d'un layout empilé à une colonne, puis s'élargissent avec des breakpoints Tailwind (`sm:`, `md:`), plutôt que l'inverse (partir du desktop et "écraser" pour mobile). La liste des départs a deux rendus distincts (cartes empilées en mobile, `<table>` classique dès `md`) plutôt qu'un seul tableau avec scroll horizontal forcé — le scroll horizontal sur un tableau de 4 colonnes est illisible sur téléphone.

## Les galères — et ce qu'elles m'ont appris

### 1. `npm run dev` ne démarrait même pas

Première surprise : `vinxi` n'était pas reconnu. En creusant, `"vinxi": "^0.0.1"` dans `package.json` ne pointait pas vers l'outil attendu mais vers un **paquet npm totalement différent** qui a réservé ce nom il y a des années (un plugin Vite d'inspection, sans rapport). Un simple `npm install` ne pouvait pas le détecter : le paquet s'installe très bien, il fait juste autre chose.

**Leçon : une version qui s'installe sans erreur n'est pas une preuve qu'elle fait ce qu'on attend.** Si un `npm install` réussit mais que le binaire attendu n'existe pas dans `node_modules/.bin`, c'est le premier réflexe à avoir — avant de soupçonner autre chose.

### 2. Le vrai problème : deux générations de TanStack Start mélangées

Le code du projet utilise l'ancien paquet `@tanstack/start` (celui basé sur Vinxi, avec `app.config.ts`), mais `package.json` avait aussi `@tanstack/react-start` (le nouveau paquet, basé sur un plugin Vite, architecture différente). Avoir les deux en même temps a fait remonter des versions incompatibles de paquets internes partagés (`@tanstack/router-generator` notamment), avec des erreurs du type "ce module n'exporte pas telle fonction" — symptôme classique de deux versions de la même dépendance qui se marchent dessus.

Pire : même en gardant uniquement l'ancien `@tanstack/start`, ses propres dépendances internes utilisent des plages de version ouvertes (`^1.120.20`) qui, un an après la publication de ce paquet, résolvent vers des versions bien plus récentes et **non rétrocompatibles** de ses propres sous-dépendances (`@tanstack/start-server-core` est passé d'un cœur HTTP `h3` v1 à un `h3-v2`/`srvx` incompatible entre-temps). Résultat : des erreurs runtime (`Cannot read properties of undefined (reading 'pathname')`) qui n'apparaissent qu'au moment d'une vraie requête, pas au démarrage.

**Leçon : un paquet deprecated avec des dépendances en plage ouverte n'est pas "figé dans le temps".** Réinstaller aujourd'hui un projet qui datait de plusieurs mois peut littéralement casser, parce que l'écosystème autour a continué à bouger sous ses pieds. La solution a été de figer explicitement, via `overrides` dans `package.json`, toute la famille de paquets `@tanstack/start*`/`@tanstack/react-start-*` à la génération de versions avec laquelle ils ont réellement été publiés ensemble.

### 3. Un `index.html` fantôme qui masquait tout

Après avoir réglé les dépendances, l'app démarrait mais affichait une page vide. La cause : un fichier `index.html` statique à la racine, reliquat d'un scaffold antérieur (probablement un point de départ Vite SPA classique avant la migration vers TanStack Start), interceptait toutes les requêtes avant qu'elles n'atteignent le vrai handler SSR. TanStack Start ne doit pas avoir de `index.html` — tout le document est généré côté serveur.

**Leçon : quand une page ne fait "rien" alors que le serveur répond bien, comparer le HTML réellement reçu au HTML attendu plutôt que de supposer que le bug est côté JS.** `curl` sur la route a immédiatement montré une réponse statique qui ne collait pas au code React.

### 4. Hydratation manquante — le bug le plus sournois

Une fois `index.html` supprimé, le serveur renvoyait bien un rendu React (le spinner "Chargement..."), et j'ai déclaré la victoire un peu vite sur la base de cette seule observation. Erreur : je n'ai vérifié que le rendu serveur, jamais que le JavaScript se chargeait réellement côté navigateur.

Deux causes cumulées :
- `app/routes/__root.tsx` ne rendait ni `<html>/<head>/<body>`, ni le composant `<Scripts />` de TanStack Router — donc aucune balise `<script>` de chargement du bundle client n'était jamais injectée dans le document envoyé.
- `app/client.tsx` appelait seulement `hydrate(router)` (qui ne fait que réconcilier les données de la route), sans jamais appeler `ReactDOM.hydrateRoot` pour monter réellement React sur le DOM.

Résultat : le serveur affichait un état figé ("Chargement des départs...") et rien ne prenait jamais le relais côté client, puisque React n'était jamais monté. Aucune erreur dans la console — juste rien qui ne se passait.

**Leçon : "ça affiche quelque chose côté serveur" n'est pas un test suffisant pour une app React SSR.** Le vrai test, c'est de vérifier dans un vrai navigateur que la requête vers l'API externe part bien — sinon on peut valider un rendu serveur qui ne sera jamais interactif. C'est en scriptant Playwright pour observer les requêtes réseau côté navigateur que le problème est apparu clairement : zéro requête vers l'API PRIM n'était jamais émise.

### 5. Tailwind configuré... mais jamais branché

`tailwind.config.js` et `postcss.config.js` existaient, mais aucun fichier `.css` avec les directives `@tailwind` n'existait nulle part dans le projet, et rien ne l'important. Résultat : toutes les classes `text-board-accent`, `bg-board-bg`, etc. étaient présentes dans le JSX mais n'avaient tout simplement aucun style généré derrière. Une capture d'écran de la page (plutôt que juste vérifier le texte présent dans le DOM) a immédiatement montré une page quasi entièrement noire sans aucune mise en forme.

**Leçon : la configuration d'un outil (fichier `.config.js` présent) ne garantit pas qu'il est effectivement utilisé.** Vérifier la chaîne complète — fichier source → import → build — plutôt que la seule présence du fichier de config.

### 6. Le "bug" qui n'en était pas un : le mauvais identifiant de gare

Une fois l'app techniquement fonctionnelle, elle restait bloquée sur "Chargement..." indéfiniment. Cette fois le problème était dans les données métier : le `MonitoringRef` (identifiant SIRI de l'arrêt) codé en dur ne correspondait à aucun arrêt existant — l'API répondait explicitement `"Le couple MonitoringRef/LineRef n'existe pas"`. Après recherche via l'API de recherche de lieux (Navitia) de PRIM, le bon identifiant de Saint-Gratien a été trouvé (`STIF:StopArea:SP:65305:`, à la place de l'ancien `71517`).

Une fois corrigé, l'app fonctionnait, mais avec zéro passage affiché la plupart du temps. En interrogeant directement l'API (temps réel *et* horaires théoriques de toute une journée), il s'est avéré que la ligne configurée par défaut ne dessert tout simplement pas cet arrêt ce jour-là dans les données (desserte très ponctuelle, ou travaux non signalés comme incident officiel). Ce n'était donc pas un bug applicatif — l'app reflétait fidèlement une réalité métier (pas de train) plutôt qu'une erreur technique.

**Leçon : avant de suspecter le code, valider les identifiants métier directement contre l'API en dehors de l'app** (un simple `curl`), et ne pas confondre "l'app affiche rien" avec "l'app est cassée" — parfois elle affiche fidèlement une absence réelle de données.

## Ce que je referais différemment

- **Fixer les versions dès le départ** (`overrides` ou lockfile commité et vérifié) plutôt que de laisser des plages ouvertes sur un paquet deprecated : ça aurait évité la moitié du temps de debug.
- **Toujours vérifier l'hydratation avec un vrai navigateur (Playwright headless suffit)** avant de considérer qu'une page SSR "fonctionne", pas seulement le HTML renvoyé par `curl`.
- **Committer un `.gitignore` dès la création du projet**, avant même le premier `git init` — pas après coup une fois qu'on se demande si la clé API a failli partir dans un commit.
- **Tester les identifiants métier (gare, ligne) contre l'API réelle avant de les coder en dur**, plutôt que de partir d'une valeur "qui a l'air plausible".

## Pour quelqu'un qui démarre un projet similaire

Si c'est pour un projet perso avec 1-2 routes, pas de logique serveur complexe, et pas de contrainte SSR forte : un SPA Vite classique avec TanStack Query est probablement plus simple à maintenir dans la durée qu'un framework full-stack comme TanStack Start, dont l'écosystème bouge encore vite. Si le SSR est vraiment nécessaire, figer les versions de tout l'écosystème `@tanstack/*` ensemble dès le premier commit, et ne jamais partir du principe qu'un paquet publié il y a plusieurs mois se réinstallera à l'identique aujourd'hui.
