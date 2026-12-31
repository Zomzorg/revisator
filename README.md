# Revisator

Jeu de révision dans le navigateur : réponds juste et assez vite pour sauter par-dessus les chaussures à dents.

```sh
npm install
npm run dev     # jeu en local
npm test        # règles et données
npm run build   # site statique dans dist/
```

- Corriger ou ajouter un verbe : `src/subjects/irregularVerbs.data.ts`
- Ajouter un sujet : créer un `Subject` et l'ajouter dans `src/subjects/index.ts`
- Règles (vies, combo, temps, paliers) : `src/game/session.ts`

Chaque push sur `main` lance les tests puis publie le jeu sur GitHub Pages.
