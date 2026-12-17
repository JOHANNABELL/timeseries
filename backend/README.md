# Back-end TS (FastAPI)

API de l'application TS, sous `/api/v1`. Conception : document « Conception du back-end – TS » ;
tables : « Dictionnaire de données – TS ».

## Organisation

```
main.py          création de l'application ; au démarrage : chargement, contrôle et empreinte de la matrice
routes.py        tous les routeurs, sous /api/v1
config.py        réglages lus dans .env (voir .env.example)
database.py      connexion PostgreSQL, sessions
commun/          erreurs au format du contrat, dépendances (session, utilisateur, admin), emails
modules/<nom>/   model.py (table), schemas.py (JSON), controller.py (règles), routes.py (HTTP)
                 utilisateurs, auth, matrice, analyses, avis_documentation, journal
alembic/         migrations de la base
contrat/         openapi.json : description de l'API produite par le code (un test vérifie qu'elle est à jour)
textes/          textes des emails en français et en anglais
tests/           tests sur une vraie base PostgreSQL
```

Les routes appellent les contrôleurs ; les contrôleurs n'importent jamais FastAPI.

## Lancer en local

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env            # puis remplir DATABASE_URL et JWT_SECRET
alembic upgrade head
uvicorn main:app --reload
```

Swagger : http://localhost:8000/docs (désactivé quand `MODE=production`).

Le serveur démarre toujours. Si le fichier de matrice (`FICHIER_MATRICE`) est absent, illisible, échoue aux
contrôles, ou si son empreinte SHA-256 diffère de celle de la version en production (table `version_matrice`),
la raison est écrite dans le terminal (« Matrice non chargée… ») et les routes qui ont besoin de la matrice
(`/catalog`, `/analyses`) répondent 503 `MATRIX_NOT_LOADED`. Les comptes fonctionnent normalement.

## Tests et qualité

```bash
TEST_DATABASE_URL=postgresql+psycopg://utilisateur@localhost/ts_test python -m pytest
ruff check . && ruff format --check .
python scripts/exporter_openapi.py   # après tout changement d'un schéma JSON
```

La base de test est vidée et reconstruite par la migration : ne jamais pointer `TEST_DATABASE_URL` vers une vraie base.

## Moteur de recommandation

`modules/matrice/moteur.py` suit le document « Scores S_cap et S_int : définition et calcul » :
S_cap (groupes capitaux) et S_int (groupes intermédiaires) sont des moyennes pondérées des notes sur les
caractéristiques connues seulement ; classement S_cap puis S_int puis nom ; modèles de même famille aux notes
identiques regroupés ; classement libre et restreint ; famille recommandée ; un scénario par groupe manquant.
Le coût (groupe « filtre ») n'entre dans aucun score. Les tests reprennent l'exemple chiffré du document.

## En attente

- Filtre du coût : la règle « trop coûteux pour les moyens déclarés » n'est pas encore définie.
- Insertion de la ligne `version_matrice` d'une nouvelle version : pas encore de script.
