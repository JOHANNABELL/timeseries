# TS · front-end

Application web de TS : React, TypeScript, Vite et Tailwind CSS. Elle ne contient aucune logique métier ; elle envoie la saisie à l'API et affiche ses réponses.

## Démarrer

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
npm run dev        # serveur de développement sur http://localhost:5173
```

## Commandes

| Commande             | Rôle                                                                  |
| -------------------- | --------------------------------------------------------------------- |
| `npm run dev`        | Serveur de développement                                              |
| `npm run build`      | Vérification des types puis build de production dans `dist/`          |
| `npm run lint`       | Analyse du code (oxlint)                                              |
| `npm run format`     | Mise en forme du code (Prettier)                                      |
| `npm run test`       | Tests unitaires (Vitest)                                              |
| `npm run check-i18n` | Vérifie que `en.json` et `fr.json` ont les mêmes clés et variables    |
| `npm run check`      | Tous les contrôles ci-dessus ; à lancer avant chaque commit sur `dev` |

## Repères

- `src/styles/index.css` : charte des maquettes (couleurs et polices) dans le bloc `@theme` de Tailwind.
- `src/i18n/` : configuration des langues et textes `locales/en.json`, `locales/fr.json`. La langue choisie est gardée dans `localStorage` sous la clé `ts_lang`.
- `scripts/check-i18n.ts` : contrôle des fichiers de textes.
