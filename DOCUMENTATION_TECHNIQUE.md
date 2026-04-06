# Documentation technique du projet 1MILLION

**Travaux pratiques — Algorithmique avancée (Problématique 1)**  
**Identification du groupe : Groupe 1**

Ce document présente l’architecture, les choix techniques et le mode d’emploi du simulateur interactif de placement de données sur un anneau distribué à cinq nœuds, basé sur Murmur3 et sur une recherche de suffixe documentée dans le cahier des charges du module.

---

## 1. Contexte et objectifs

Les systèmes de stockage distribué répartissent souvent les clés sur plusieurs nœuds à l’aide d’une fonction de hachage. Murmur3 produit, à partir d’une chaîne, un entier (token) qui détermine le segment de l’anneau, donc le nœud responsable. Cette approche favorise une bonne répartition mais ne préserve pas un ordre métier naturel : deux enregistrements liés peuvent se retrouver sur des nœuds différents.

Le projet **1MILLION** illustre une stratégie de contournement : ajouter un **suffixe** numéroté à la clé (`_0`, `_1`, etc.) jusqu’à ce que le token calculé tombe dans la tranche du **nœud cible** tout en respectant une contrainte d’**ordre strict** par rapport au token précédent lorsque l’on enchaîne des insertions dans une même série logique (identifiée par un index de partition).

Les trois contraintes visées sont les suivantes : répartition équilibrée sur cinq nœuds, regroupement des données liées sur un même nœud lorsque c’est explicitement demandé, et préservation de l’ordre des tokens au sein d’une même partition ciblée vers un nœud donné.

---

## 2. Répartition des rôles dans le dépôt

Le dépôt est organisé en deux parties distinctes qui communiquent uniquement par une API HTTP REST.

**Backend (Python).** Implémentation de l’algorithme `findMatchingSuffix`, exposition des routes Flask, maintien de l’état de l’anneau en mémoire, script de benchmark mesurant temps et mémoire.

**Frontend (Vue.js).** Interface de simulation : visualisation de l’anneau, saisie manuelle, démonstration automatique, graphiques de performance, vue de comparaison avant ou après suffixe, persistance locale des préférences et de l’historique récent.

Le déploiement cible décrit dans le cahier des charges prévoit deux applications sur Coolify (Nixpacks) : une pour l’API, une pour les fichiers statiques du build frontend, avec une variable d’environnement pointant l’URL du backend.

---

## 3. Architecture logicielle

### 3.1 Vue d’ensemble

Le navigateur exécute une application monopage construite avec Vite. Les requêtes vers l’API utilisent le préfixe `/api` ; en développement, le serveur de développement Vite relaie ces requêtes vers le port 5000 où écoute Flask. Le navigateur conserve également une copie de l’état affiché et de l’historique dans le stockage local (`localStorage`) sous des clés préfixées par `1million_`.

Le serveur Flask maintient un dictionnaire `ring_state` indexé par `node_1` à `node_5`. Chaque liste contient des objets décrivant les clés finales insérées, le token, l’index de partition et un horodatage lorsque l’API l’ajoute.

### 3.2 Pile technologique

**Côté serveur :** Python 3.11 recommandé sur les postes de développement Windows pour disposer de roues précompilées pour la bibliothèque `mmh3`. Flask 3, flask-cors, mmh3 4.1.

**Côté client :** Vue 3 (Composition API), Pinia pour l’état global, Tailwind CSS pour la mise en forme, Chart.js avec l’adaptateur vue-chartjs pour les graphiques du benchmark, Vite 5 comme outil de build.

---

## 4. Modèle de données de l’anneau

L’espace des tokens est l’intervalle entier de 0 à 1 000 000 inclus. Il est découpé en cinq plages contiguës de largeur égale (à l’ajustement près sur la dernière borne), chacune associée à un nœud numéroté de 1 à 5. Les bornes exactes sont alignées sur le cahier des charges (par exemple le nœud 1 couvre 0 à 199 999, le nœud 5 couvre 800 000 à 1 000 000).

La fonction `murmur3_token` applique `mmh3.hash` sur la chaîne complète (clé métier plus suffixe éventuel), en non signé, puis réduit le résultat modulo 1 000 001 pour retomber dans la plage annoncée.

---

## 5. Algorithme principal

La procédure `findMatchingSuffix` reçoit une clé de base, un index de partition (conservé pour la cohérence avec le reste du système et le stockage), un identifiant de nœud cible entre 1 et 5, et le token précédent pour la même combinaison partition et nœud lorsque l’on enchaîne des insertions ordonnées.

L’algorithme parcourt les suffixes `_0`, `_1`, `_2`, etc., concaténés à la clé de base. Pour chaque candidat, il calcule le token. Il s’arrête lorsque le token appartient à la plage du nœud cible **et** est strictement supérieur au `previous_token` fourni. Un plafond d’itérations évite une boucle infinie lorsque la contrainte devient impossible (par exemple lorsque le token précédent a déjà atteint la borne haute de la tranche).

Le temps d’exécution mesuré pour la réponse JSON est obtenu avec `time.perf_counter`.

---

## 6. API REST

Toutes les routes renvoient du JSON. Les corps de requête attendus sont en `application/json` lorsque des données sont nécessaires.

**POST `/api/find-suffix`.** Corps : `key`, `partition_index`, `target_node`, `previous_token`. Réponse typique : `suffix`, `final_key`, `token`, `node`, `iterations`, `time_ms`. L’entrée est ajoutée à la liste du nœud cible dans `ring_state`.

**GET `/api/ring-state`.** Réponse : l’objet `ring_state` complet.

**POST `/api/benchmark`.** Corps : `keys` (tableau de chaînes), `target_node`. Le script de benchmark invoque `findMatchingSuffix` pour chaque clé avec une partition distincte (indice `i + 1`) et `previous_token` à `-1` à chaque appel, afin de mesurer le coût moyen par insertion sans saturer prématurément la tranche du nœud par une chaîne globale de tokens croissants. Les résultats incluent des statistiques agrégées, la répartition par nœud, et des mesures mémoire via `tracemalloc`. Les insertions correspondantes sont également reflétées dans `ring_state` pour cohérence avec l’onglet de visualisation.

**POST `/api/reset`.** Vide toutes les listes de `ring_state`. Réponse : `{ "success": true }`.

Les erreurs de validation ou les impossibilités algorithmiques renvoient un code HTTP approprié et un corps JSON contenant un champ `error` lorsque c’est applicable.

---

## 7. Interface utilisateur

L’application est structurée en trois zones principales accessibles par des onglets : Simulateur, Benchmark, Comparaison.

**Simulateur.** Colonne principale : anneau SVG avec arcs colorés par nœud, positionnement des tokens, animations d’insertion. Colonne latérale : panneau en mode manuel (clé, index de partition, nœud cible) ou en mode démonstration (dix insertions scriptées avec délai entre chaque pas). Historique des vingt dernières opérations. Réinitialisation combinant appel à l’API et effacement du stockage local.

**Benchmark.** Sélection du nœud cible, lancement de cinquante insertions synthétiques, affichage de graphiques en barres, en ligne et en secteurs, ainsi que des indicateurs statistiques agrégés.

**Comparaison.** Tableau d’exemples illustrant le comportement avec ou sans suffixe ; mini-anneaux statiques à titre pédagogique ; zone permettant de soumettre une clé personnalisée via le même mécanisme que le simulateur.

Un clic sur un arc du grand anneau ouvre une fenêtre modale listant les entrées du nœud concerné.

---

## 8. Persistance côté navigateur

Pinia synchronise avec le stockage local les clés suivantes : état de l’anneau tel que renvoyé par le serveur, historique des insertions, dernier résultat de benchmark. Cela permet de retrouver un contexte après rechargement de page sans exiger de base de données côté client au-delà du mécanisme du navigateur.

---

## 9. Installation et exécution en local

**Backend.** Créer un environnement virtuel Python 3.11, activer l’environnement, installer les dépendances listées dans `backend/requirements.txt`, lancer `python app.py` depuis le répertoire `backend`. Le service écoute sur le port 5000.

**Frontend.** Installer les dépendances npm dans `frontend`, lancer `npm run dev`. Ouvrir l’URL indiquée par Vite (souvent le port 5173). Le fichier de configuration Vite redirige le chemin `/api` vers `http://localhost:5000`.

**Build de production frontend.** Commande `npm run build` dans `frontend`, sortie dans `frontend/dist`. La variable `VITE_API_URL` doit pointer vers l’URL publique du backend lors du build si le frontend et l’API ne partagent pas la même origine.

Le fichier `LANCER.md` à la racine du dépôt reprend ces commandes de façon opérationnelle.

---

## 10. Fichiers sensibles et dépôt Git

Les répertoires `node_modules`, les environnements virtuels Python, les artefacts de build `dist`, les caches `__pycache__` et les fichiers d’environnement locaux contenant des secrets ne doivent pas être versionnés. Un fichier `.gitignore` à la racine du projet recense les motifs usuels. Toute URL ou clé spécifique à un environnement de production doit rester hors dépôt ou être injectée par la plateforme d’hébergement.

---

## 11. Limites et perspectives

La recherche de suffixe est une approche par force brute : elle est simple à expliquer et à mettre en œuvre, mais le pire cas peut exiger de nombreuses itérations. En production à grande échelle, des optimisations ou des modèles de données différents seraient nécessaires. Le simulateur ne reproduit pas l’ensemble des mécanismes d’un moteur comme Apache Cassandra (gossip, vnodes, réplication), mais permet de visualiser la tension entre répartition par hachage, placement ciblé et ordre logique.

---

## 12. Conclusion

Le groupe 1 a livré une application web complète respectant la séparation frontend et backend, un contrat d’API stable, et une démonstration pédagogique du placement ordonné sur un anneau à tokens bornés. Cette documentation synthétise l’état du projet au moment du rendu et peut servir de support à la soutenance orale et à l’évaluation.

---

*Document rédigé pour le rendu académique — Projet 1MILLION — Groupe 1.*
