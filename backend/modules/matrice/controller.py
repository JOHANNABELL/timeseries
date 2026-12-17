"""Versions de la matrice et catalogue public."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from modules.matrice.chargeur import Matrice
from modules.matrice.model import VersionMatrice
from modules.matrice.schemas import CatalogueSortie, GroupeSortie, ModeleSortie, VarianteSortie, VersionCourte


class EmpreinteRefusee(Exception):
    """Le fichier chargé ne correspond pas à la version en production."""


def version_en_production(db: Session) -> VersionMatrice | None:
    return db.scalar(select(VersionMatrice).where(VersionMatrice.en_production.is_(True)))


def controler_empreinte(db: Session, empreinte: str) -> VersionMatrice:
    """Renvoie la version en production si son empreinte est celle du fichier chargé ; sinon refuse."""
    version = version_en_production(db)
    if version is None:
        raise EmpreinteRefusee("Aucune version de la matrice n'est en production dans la table version_matrice.")
    if version.empreinte_matrice != empreinte:
        raise EmpreinteRefusee(
            f"L'empreinte du fichier ({empreinte}) diffère de celle de la version {version.numero} "
            f"en production ({version.empreinte_matrice})."
        )
    return version


def _groupes(matrice: Matrice, nature: str) -> list[GroupeSortie]:
    return [
        GroupeSortie(
            key=g.code,
            variants=[
                VarianteSortie(code=v.code, label=v.caracteristique)
                for v in matrice.variantes.values()
                if v.groupe == g.code
            ],
        )
        for g in matrice.groupes.values()
        if g.nature == nature
    ]


def catalogue(matrice: Matrice, version: VersionCourte) -> CatalogueSortie:
    return CatalogueSortie(
        matrix_version=version,
        data_characteristics=_groupes(matrice, "donnees"),
        task_characteristics=_groupes(matrice, "tache"),
        models=[ModeleSortie(key=m, family=f) for m, f in matrice.familles_modeles.items()],
    )


def lister_versions(db: Session) -> list[VersionMatrice]:
    return list(db.scalars(select(VersionMatrice).order_by(VersionMatrice.numero.desc())).all())
