# 1MILLION — Frontend (Vue 3)

## Prérequis

- **Node.js** 18+ (recommandé)
- **Backend Flask** sur le port **5000** pour les appels API (sinon erreurs réseau en dev)

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173 — proxy /api → localhost:5000
npm run build    # sortie dans dist/
npm run preview  # prévisualiser le build
```

## Variables d’environnement

- **Développement** : laisser `VITE_API_URL` vide pour utiliser le proxy Vite (`/api` → `http://localhost:5000`).
- **Production** : définir `VITE_API_URL` vers l’URL HTTPS du backend (voir `.env.production`).

## Animation / SVG

Aucune image externe requise : anneau en **SVG** + **CSS** (Tailwind + keyframes dans `src/style.css`).
