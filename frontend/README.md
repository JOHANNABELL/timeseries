# TS · front-end

Application web de TS : React, TypeScript, Vite et Tailwind CSS. Elle ne contient aucune logique métier : elle envoie la saisie à l'API et affiche ses réponses.

## Démarrer

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
npm run dev:mock   # avec l'API simulée, sans back-end : http://localhost:5173
npm run dev        # avec le vrai back-end, attendu sur /api/v1 (VITE_API_URL pour une autre adresse)
```

Avec l'API simulée, un compte de démonstration existe : `demo@ts.local` / `demo-password-123`.
Les emails (confirmation, mot de passe oublié) ne partent pas : leur lien est écrit dans la console du navigateur.
Les recommandations renvoyées par l'API simulée sont **fabriquées** pour faire tourner l'interface ; ce ne sont pas des résultats de la matrice.
Pour repartir de zéro : `localStorage.removeItem('ts_mock_db')` dans la console, puis recharger.

## Commandes

| Commande             | Rôle                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev:mock`   | Développement avec l'API simulée (MSW)                                                      |
| `npm run dev`        | Développement avec le vrai back-end                                                         |
| `npm run build`      | Vérification des types puis build de production dans `dist/` (sans l'API simulée)           |
| `npm run lint`       | Analyse du code (oxlint)                                                                    |
| `npm run format`     | Mise en forme du code (Prettier)                                                            |
| `npm run test`       | Tests unitaires et parcours complets (Vitest, Testing Library, API simulée)                 |
| `npm run check-i18n` | Mêmes clés et variables dans `en.json` et `fr.json` ; chaque clé écrite dans le code existe |
| `npm run check`      | Tous les contrôles ci-dessus ; à lancer avant chaque commit sur `dev`                       |

## Organisation

```text
src/
├── main.tsx, App.tsx          # démarrage, fournisseurs, routes (pages chargées à la demande)
├── api/                       # httpClient (seul point d'accès à l'API) et types du contrat d'API
├── contexts/                  # AuthContext (compte), DataContext (catalogue, analyses, rapport, avis)
├── routes/ProtectedRoute.tsx  # pages connectées et pages réservées aux visiteurs
├── pages/                     # une page par écran des maquettes
├── components/                # ui, layout, brand (logo animé), auth, analyses, results, docs
├── lib/                       # mise en forme (dates, scores, libellés), petits hooks
├── i18n/                      # configuration et textes locales/en.json, locales/fr.json
├── mocks/                     # API simulée (développement et tests uniquement)
├── styles/                    # charte (@theme Tailwind) et animations des maquettes
└── test/                      # préparation des tests et parcours complets
```

## Règles

- Seuls `AuthContext` et `DataContext` appellent l'API, toujours par `api/httpClient.ts`.
- Le jeton d'accès reste en mémoire ; le jeton de renouvellement est un cookie `httpOnly` posé par le serveur. Sur une réponse 401, le client renouvelle une seule fois puis rejoue la requête.
- Aucun texte écrit en dur : tout passe par `t('…')` et les fichiers de textes.
- Les animations sont coupées quand l'utilisateur demande moins d'animations (`prefers-reduced-motion`).
