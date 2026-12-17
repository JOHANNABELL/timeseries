"""Moteur de recommandation : fonction pure, sans base de données ni HTTP.

Règles déjà fixées par le projet :
- aucune valeur par défaut pour une caractéristique absente ;
- classement sur les caractéristiques connues : S_cap décroissant, puis S_int décroissant en cas d'égalité ;
- un scénario par groupe manquant : le classement qu'on obtiendrait pour chaque variante de ce groupe.

EN ATTENTE : les formules de S_cap et S_int ne sont pas encore décidées. Elles arrivent par un objet
`Notation` injecté. Tant qu'aucune notation n'est branchée, `NOTATION_EN_ATTENTE` refuse de calculer,
et l'API répond « moteur pas prêt » au lieu d'inventer des scores.
"""

from dataclasses import dataclass
from typing import Protocol

from modules.matrice.chargeur import Matrice

TYPE_EXCLUSION = "exclusion"
TYPE_PENALITE = "penalite"


@dataclass(frozen=True)
class Scores:
    s_cap: float
    s_int: float


class Notation(Protocol):
    def noter(self, matrice: Matrice, modele: str, profil: dict[str, str]) -> Scores: ...


class NotationPasPrete(Exception):
    """Les formules de S_cap et S_int ne sont pas encore fixées."""


class _NotationEnAttente:
    def noter(self, matrice: Matrice, modele: str, profil: dict[str, str]) -> Scores:
        raise NotationPasPrete("Les formules de S_cap et S_int ne sont pas encore définies.")


NOTATION_EN_ATTENTE: Notation = _NotationEnAttente()


def _exclusions(matrice: Matrice, profil: dict[str, str], modeles: list[str]) -> list[dict]:
    variantes = set(profil.values())
    return [
        {
            "modele": r.modele,
            "variante": r.variante,
            "type": r.type_regle,
            "note_fixee": r.note_fixee,
            "raison_fr": r.raison.fr,
            "raison_en": r.raison.en,
        }
        for r in matrice.regles
        if r.modele in modeles and r.variante in variantes
    ]


def _classement(matrice: Matrice, notation: Notation, profil: dict[str, str], modeles: list[str]) -> list[dict]:
    exclus = {e["modele"] for e in _exclusions(matrice, profil, modeles) if e["type"] == TYPE_EXCLUSION}
    retenus = [m for m in modeles if m not in exclus]
    scores = {m: notation.noter(matrice, m, profil) for m in retenus}
    # Ordre stable : à égalité parfaite, l'ordre des modèles dans la matrice départage.
    ordonnes = sorted(retenus, key=lambda m: (-scores[m].s_cap, -scores[m].s_int))
    return [
        {
            "rang": rang,
            "modele": m,
            "famille": matrice.familles_modeles[m],
            "s_cap": scores[m].s_cap,
            "s_int": scores[m].s_int,
        }
        for rang, m in enumerate(ordonnes, start=1)
    ]


def recommander(matrice: Matrice, notation: Notation, profil: dict[str, str], modeles: list[str]) -> dict:
    """Construit le contenu de `resultat_json` (forme décrite dans le dictionnaire de données)."""
    ordre = [m for m in matrice.modeles if m in modeles]
    groupes_manquants = [g for g in matrice.groupes if g not in profil]
    scenarios = [
        {
            "groupe": groupe,
            # PROVISOIRE (forme à fixer) : pour chaque variante, les modèles dans l'ordre du classement.
            "si": {
                variante: [c["modele"] for c in _classement(matrice, notation, {**profil, groupe: variante}, ordre)]
                for variante in matrice.variantes_du_groupe(groupe)
            },
        }
        for groupe in groupes_manquants
    ]
    return {
        "version_matrice": {"numero": None, "empreinte": None},  # rempli par le contrôleur
        "profil_connu": dict(profil),
        "groupes_manquants": groupes_manquants,
        "classement": _classement(matrice, notation, profil, ordre),
        "exclus": _exclusions(matrice, profil, ordre),
        "scenarios": scenarios,
        "avertissements": [],
    }
