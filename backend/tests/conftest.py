"""Préparation des tests : base PostgreSQL de test, matrice fictive, application et clients.

Les tests tournent sur PostgreSQL (jsonb, index partiels, gen_random_uuid), jamais sur SQLite.
Adresse de la base : variable TEST_DATABASE_URL.
"""

import os
import secrets
import tempfile
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

import pytest

DOSSIER_TEMP = Path(tempfile.mkdtemp(prefix="ts-tests-"))
CHEMIN_MATRICE = DOSSIER_TEMP / "matrice_production_v1.xlsx"

os.environ.update(
    MODE="test",
    DATABASE_URL=os.environ.get("TEST_DATABASE_URL", "postgresql+psycopg://postgres@/ts_test?host=/tmp/pg&port=5433"),
    JWT_SECRET=secrets.token_urlsafe(48),
    COOKIE_SECURISE="false",
    FICHIER_MATRICE=str(CHEMIN_MATRICE),
    EXPEDITEUR="console",
)

from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from alembic import command  # noqa: E402
from commun.emails import ExpediteurMemoire  # noqa: E402
from config import DOSSIER_BACKEND  # noqa: E402
from database import moteur, nouvelle_session  # noqa: E402
from main import create_app  # noqa: E402
from modules.auth import motdepasse  # noqa: E402
from modules.matrice.chargeur import empreinte  # noqa: E402
from modules.matrice.model import VersionMatrice  # noqa: E402
from modules.utilisateurs.model import Utilisateur  # noqa: E402
from tests import fabriques  # noqa: E402

MOT_DE_PASSE = "mot-de-passe-solide-123"
# « analyse » est un mot réservé de PostgreSQL : il faut le mettre entre guillemets en SQL brut.
TABLES = '"analyse", journal, avis_documentation, version_matrice, utilisateur'


@pytest.fixture(scope="session", autouse=True)
def schema() -> Iterator[None]:
    """La base de test est construite par la migration elle-même : on teste aussi la migration."""
    config = Config(str(DOSSIER_BACKEND / "alembic.ini"))
    command.downgrade(config, "base")
    command.upgrade(config, "head")
    yield
    moteur().dispose()


@pytest.fixture(autouse=True)
def base_vide() -> None:
    with moteur().begin() as connexion:
        connexion.execute(text(f"TRUNCATE {TABLES} CASCADE"))


def mettre_en_production(chemin: Path, numero: int = 1) -> VersionMatrice:
    with nouvelle_session() as db:
        version = VersionMatrice(
            numero=numero,
            date_calcul=datetime.now(UTC),
            parametres_json={"rho": 0.5},
            en_production=True,
            fichier_matrice=chemin.name,
            empreinte_matrice=empreinte(chemin),
        )
        db.add(version)
        db.commit()
        db.refresh(version)
        return version


@pytest.fixture
def expediteur() -> ExpediteurMemoire:
    return ExpediteurMemoire()


@pytest.fixture
def client(expediteur: ExpediteurMemoire) -> Iterator[TestClient]:
    fabriques.ecrire(CHEMIN_MATRICE)
    mettre_en_production(CHEMIN_MATRICE)
    application = create_app(notation=fabriques.NotationFactice(), expediteur=expediteur)
    with TestClient(application) as c:  # « with » déclenche le démarrage (chargement de la matrice)
        yield c


def creer_utilisateur(email: str = "pro@exemple.org", role: str = "professional", confirme: bool = True) -> Utilisateur:
    with nouvelle_session() as db:
        u = Utilisateur(
            email=email,
            mot_de_passe_hache=motdepasse.hacher(MOT_DE_PASSE),
            role=role,
            compte_confirme=confirme,
            consentement=True,
        )
        db.add(u)
        db.commit()
        db.refresh(u)
        return u


def entete(client: TestClient, email: str) -> dict[str, str]:
    reponse = client.post("/api/v1/auth/signin", json={"email": email, "password": MOT_DE_PASSE})
    assert reponse.status_code == 200, reponse.text
    return {"Authorization": f"Bearer {reponse.json()['access_token']}"}


@pytest.fixture
def pro(client: TestClient) -> dict[str, str]:
    creer_utilisateur("pro@exemple.org")
    return entete(client, "pro@exemple.org")


@pytest.fixture
def admin(client: TestClient) -> dict[str, str]:
    creer_utilisateur("admin@exemple.org", role="admin")
    return entete(client, "admin@exemple.org")
