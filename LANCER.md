# Lancer le projet 1MILLION (backend + frontend)

## Prérequis

- **Python 3.10+** avec `pip`
- **Node.js 18+** avec `npm`

---

## 1) Backend (Flask — port **5000**)

Dans un premier terminal :

```powershell
cd c:\Users\ISSA\Desktop\1million\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Tu dois voir Flask écouter sur `0.0.0.0:5000`.

**Test rapide** (optionnel) : dans un autre terminal, `curl http://127.0.0.1:5000/api/ring-state` doit renvoyer du JSON.

---

## 2) Frontend (Vite — port **5173**)

Dans un **deuxième** terminal :

```powershell
cd c:\Users\ISSA\Desktop\1million\frontend
npm install
npm run dev
```

Ouvre l’URL affichée (souvent **http://localhost:5173**).  
Le proxy Vite envoie les requêtes `/api/*` vers **http://localhost:5000**.

---

## Ordre recommandé

1. D’abord le **backend** (sinon le front affiche des erreurs réseau).
2. Ensuite le **frontend**.

---

## Build production (frontend uniquement)

```powershell
cd c:\Users\ISSA\Desktop\1million\frontend
npm run build
```

Sortie dans `frontend/dist/`. Définir `VITE_API_URL` vers l’URL HTTPS du backend en prod.
