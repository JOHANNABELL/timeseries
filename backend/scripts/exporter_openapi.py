"""Écrit contrat/openapi.json, la description de l'API produite par le code.

Le fichier est versionné ; un test vérifie qu'il est à jour. Toute modification d'un schéma JSON
apparaît donc dans la revue de code, et le front-end peut générer ses types à partir de ce fichier.

Usage (depuis backend/) : python scripts/exporter_openapi.py
"""

import json
import os
import sys
from pathlib import Path

DOSSIER_BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(DOSSIER_BACKEND))
# Valeurs factices : la description de l'API ne dépend ni de la base ni du secret.
os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://inutilise@localhost/inutilise")
os.environ.setdefault("JWT_SECRET", "x" * 32)

from main import create_app  # noqa: E402

CHEMIN = DOSSIER_BACKEND / "contrat" / "openapi.json"


def texte_openapi() -> str:
    return json.dumps(create_app().openapi(), ensure_ascii=False, indent=2, sort_keys=True) + "\n"


if __name__ == "__main__":
    CHEMIN.write_text(texte_openapi(), encoding="utf-8")
    print(f"Écrit : {CHEMIN}")
