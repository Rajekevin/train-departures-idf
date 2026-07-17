# Départs IDF 🚆

![License: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-FF4154)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)

PWA affichant en temps réel les prochains départs d'un arrêt Île-de-France Mobilités, sous la forme d'un tableau d'affichage de gare : prochain train mis en avant, liste des départs suivants, et un mode "écran de gare" plein écran pensé pour être affiché sur une borne/tablette.

![Capture d'écran de Départs IDF](docs/screenshot.png)

## Stack technique

- [TanStack Start](https://tanstack.com/start) (React 19, SSR, routing par fichiers) sur Vinxi/Vite
- [TanStack Query](https://tanstack.com/query) pour le fetch temps réel et l'auto-refresh
- Tailwind CSS
- [API PRIM](https://prim.iledefrance-mobilites.fr) (Île-de-France Mobilités) — flux SIRI Stop Monitoring

## Fonctionnalités

- ✅ Temps réel via API PRIM (Île-de-France Mobilités)
- ✅ Actualisation automatique toutes les 30 secondes
- ✅ Compte à rebours en direct
- ✅ Calcul du temps de départ de domicile (marge de marche configurable)
- ✅ Mode "Écran de gare" en plein écran (route `/screen`)
- ✅ PWA installable
- ✅ Responsive mobile-first et desktop
- ✅ Gestion des retards, suppressions et données non temps réel

## Configuration

### 1. Clé API PRIM

1. Créez un compte sur [prim.iledefrance-mobilites.fr](https://prim.iledefrance-mobilites.fr)
2. Générez une clé API (accès au flux "Stop Monitoring")
3. Copiez `.env.example` vers `.env` et renseignez `VITE_PRIM_API_KEY`

**⚠️ Ne committez jamais votre `.env`.** Il est listé dans `.gitignore` et ne doit jamais partir sur le dépôt — il contient votre clé API personnelle. Seul `.env.example` (sans valeurs réelles) doit être versionné. Si vous avez un doute avant un commit, vérifiez avec `git status` que `.env` n'apparaît pas dans les fichiers suivis.

### 2. Arrêt et ligne à afficher

Renseignez dans `.env` :

```
VITE_STOP_ID=STIF:StopArea:SP:xxxxx:
VITE_LINE_ID=STIF:Line::Cxxxxx:
```

Pour trouver les bons identifiants de votre arrêt, interrogez l'API Navitia de PRIM (avec votre clé) :

```bash
curl "https://prim.iledefrance-mobilites.fr/marketplace/v2/navitia/places?q=NOM_DE_LA_GARE&type[]=stop_area" \
  -H "apiKey: VOTRE_CLE"
```

Le champ `id` renvoyé (ex. `stop_area:IDFM:65305`) donne le numéro à utiliser au format SIRI : `STIF:StopArea:SP:65305:`. Le `LineRef` se trouve de la même façon via `.../lines` sur le stop_area, ou dans les résultats de la recherche `places`.

Par défaut, le projet est configuré pour Saint-Gratien → Bibliothèque François-Mitterrand (ligne C).

## Installation

```bash
npm install
npm run dev
```

L'application est servie sur [http://localhost:3000](http://localhost:3000).

## Build / déploiement

```bash
npm run build
npm run start
```

Préconfiguré pour un déploiement Vercel (voir le `preset: "vercel"` dans `app.config.ts`).

## Routes

- `/` — tableau de bord complet (prochain train + liste des départs suivants)
- `/screen` — mode "écran de gare" plein écran, optimisé pour un affichage sur borne

## Limites connues

- Si l'arrêt/ligne configurés n'ont aucun passage réel ou théorique ce jour-là (travaux, service suspendu, desserte très ponctuelle...), l'app affichera honnêtement "Aucun autre départ prévu" — ce n'est pas un bug, c'est ce que renvoie l'API en temps réel.
- Les icônes PWA (`icon-192x192.png`, `icon-512x512.png`) référencées dans `manifest.json` ne sont pas encore fournies dans `public/`.
