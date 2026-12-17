"""Versions de la matrice et catalogue public."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from modules.matrice.chargeur import Matrice
from modules.matrice.model import VersionMatrice
from modules.matrice.schemas import (
    CatalogueSortie,
    FamilleSortie,
    GroupeSortie,
    Libelles,
    ModeleSortie,
    VarianteSortie,
    VersionCourte,
)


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


def _libelles(libelles) -> Libelles:
    return Libelles(fr=libelles.fr, en=libelles.en)


def _ordre(valeur: object) -> int | None:
    return valeur if isinstance(valeur, int) and not isinstance(valeur, bool) else None


def _groupes(matrice: Matrice, nature: str) -> list[GroupeSortie]:
    groupes = [g for g in matrice.groupes.values() if g.nature == nature]
    groupes.sort(key=lambda g: (_ordre(g.ordre) is None, _ordre(g.ordre) or 0))
    return [
        GroupeSortie(
            key=g.code,
            role=g.role,
            order=_ordre(g.ordre),
            label=_libelles(g.libelles),
            variants=[
                VarianteSortie(code=v.code, label=_libelles(v.libelles), help=_libelles(v.aide))
                for v in matrice.variantes.values()
                if v.groupe == g.code
            ],
        )
        for g in groupes
    ]


def catalogue(matrice: Matrice, version: VersionCourte) -> CatalogueSortie:
    return CatalogueSortie(
        matrix_version=version,
        data_characteristics=_groupes(matrice, "donnees"),
        task_characteristics=_groupes(matrice, "tache"),
        families=[
            FamilleSortie(key=f.code, recommendable=f.recommandable, label=_libelles(f.libelles))
            for f in matrice.familles_detail.values()
        ],
        models=[
            ModeleSortie(key=m.code, family=m.famille, equivalence=m.equivalence, label=_libelles(m.libelles))
            for m in matrice.modeles_detail.values()
        ],
    )


def lister_versions(db: Session) -> list[VersionMatrice]:
    return list(db.scalars(select(VersionMatrice).order_by(VersionMatrice.numero.desc())).all())
