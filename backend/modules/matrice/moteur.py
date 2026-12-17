"""Moteur de recommandation : fonctions pures, sans base de données ni HTTP.

Suit le document « Scores S_cap et S_int : définition et calcul » (17 déc. 2026) :
1. exclusions : un modèle exclu par une règle sur une variante du profil ne reçoit aucun score ;
2. scores : moyennes pondérées des notes, sur les groupes capitaux (S_cap) ou intermédiaires (S_int)
   connus seulement ; une caractéristique inconnue est retirée du calcul, jamais remplacée ;
3. regroupement : deux modèles de la même famille aux notes identiques sur tout le profil partagent une place ;
4. tri : S_cap décroissant, puis S_int décroissant, puis nom du modèle ; mêmes S_cap et S_int = même rang ;
5. famille recommandée : celle dont le meilleur modèle a le S_cap le plus haut (familles recommandables seulement).
Deux classements : libre (tous les modèles de la matrice) et restreint (modèles choisis ; un modèle choisi
mais exclu va en dernier). Le coût (groupe « filtre ») n'entre dans aucun score.

Les pénalités ne modifient pas les notes : dans la matrice, la note fixée par une pénalité est déjà la note
de la case. Elles sont seulement signalées dans « exclus ».
"""

from dataclasses import dataclass
from typing import Protocol

from modules.matrice.chargeur import Matrice

TYPE_EXCLUSION = "exclusion"
ROLE_CAPITAL = "capital"
ROLE_INTERMEDIAIRE = "intermediaire"
ROLE_FILTRE = "filtre"


@dataclass(frozen=True)
class Scores:
    s_cap: float | None  # None : aucun groupe capital connu (rien à moyenner)
    s_int: float | None  # None : aucun groupe intermédiaire connu


class Notation(Protocol):
    def noter(self, matrice: Matrice, modele: str, profil: dict[str, str]) -> Scores: ...


def _moyenne_ponderee(matrice: Matrice, modele: str, profil: dict[str, str], role: str) -> float | None:
    """Σ w_c · note(M, p(c)) / Σ w_c, sur les groupes du rôle demandé qui sont connus dans le profil."""
    numerateur = denominateur = 0.0
    for groupe, variante in profil.items():
        g = matrice.groupes[groupe]
        if g.role != role:
            continue
        poids = float(g.poids)  # type: ignore[arg-type]  (vérifié au démarrage)
        numerateur += poids * float(matrice.notes[modele][variante])  # type: ignore[arg-type]
        denominateur += poids
    return numerateur / denominateur if denominateur else None


class NotationMatrice:
    """S_cap et S_int tels que définis par le projet."""

    def noter(self, matrice: Matrice, modele: str, profil: dict[str, str]) -> Scores:
        return Scores(
            s_cap=_moyenne_ponderee(matrice, modele, profil, ROLE_CAPITAL),
            s_int=_moyenne_ponderee(matrice, modele, profil, ROLE_INTERMEDIAIRE),
        )


NOTATION_MATRICE: Notation = NotationMatrice()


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


def _exclus(matrice: Matrice, profil: dict[str, str]) -> set[str]:
    variantes = set(profil.values())
    return {r.modele for r in matrice.regles if r.type_regle == TYPE_EXCLUSION and r.variante in variantes}


def _cle_tri(s_cap: float | None, s_int: float | None, nom: str) -> tuple:
    # Décroissant sur les scores ; un score absent (None) se range après tout score connu.
    return (s_cap is None, -(s_cap or 0.0), s_int is None, -(s_int or 0.0), nom)


def _places(matrice: Matrice, notation: Notation, profil: dict[str, str], modeles: list[str]) -> list[dict]:
    """Places classées des modèles donnés (aucun n'est exclu ici), avec regroupement et rangs partagés."""
    scores = {m: notation.noter(matrice, m, profil) for m in modeles}
    # Regroupement : même famille et mêmes notes sur toutes les variantes connues du profil.
    groupes: dict[tuple, list[str]] = {}
    for m in sorted(modeles):
        signature = (matrice.familles_modeles[m], tuple(matrice.notes[m][v] for v in profil.values()))
        groupes.setdefault(signature, []).append(m)
    places = [
        {"modeles": membres, "famille": famille, "s_cap": scores[membres[0]].s_cap, "s_int": scores[membres[0]].s_int}
        for (famille, _), membres in groupes.items()
    ]
    places.sort(key=lambda p: _cle_tri(p["s_cap"], p["s_int"], p["modeles"][0]))
    # Rang partagé : deux places aux mêmes S_cap et S_int ont le même rang (rang suivant = position).
    for position, place in enumerate(places, start=1):
        precedente = places[position - 2] if position > 1 else None
        meme = precedente is not None and (precedente["s_cap"], precedente["s_int"]) == (place["s_cap"], place["s_int"])
        place["rang"] = precedente["rang"] if meme else position
        place["exclu"] = False
    return places


def _classement(matrice: Matrice, notation: Notation, profil: dict[str, str], modeles: list[str]) -> list[dict]:
    """Modèles autorisés classés, puis modèles exclus en dernier (sans score)."""
    exclus = _exclus(matrice, profil)
    places = _places(matrice, notation, profil, [m for m in modeles if m not in exclus])
    rang_exclus = len(places) + 1
    places += [
        {
            "rang": rang_exclus,
            "modeles": [m],
            "famille": matrice.familles_modeles[m],
            "s_cap": None,
            "s_int": None,
            "exclu": True,
        }
        for m in sorted(m for m in modeles if m in exclus)
    ]
    return places


def _famille_recommandee(matrice: Matrice, places: list[dict]) -> str | None:
    """Les places sont déjà triées : la première place d'une famille recommandable donne la famille."""
    for place in places:
        famille = matrice.familles_detail.get(place["famille"])
        if not place["exclu"] and place["s_cap"] is not None and famille and famille.recommandable:
            return place["famille"]
    return None


def recommander(matrice: Matrice, notation: Notation, profil: dict[str, str], modeles: list[str]) -> dict:
    """Construit le contenu de `resultat_json`. `modeles` : les modèles choisis (classement restreint)."""
    tous = list(matrice.modeles)
    choisis = [m for m in tous if m in modeles]
    libre = [p for p in _classement(matrice, notation, profil, tous) if not p["exclu"]]
    groupes_manquants = [g for g in matrice.groupes if g not in profil]
    scenarios = [
        {
            "groupe": groupe,
            "si": {
                variante: [
                    p["modeles"]
                    for p in _classement(matrice, notation, {**profil, groupe: variante}, tous)
                    if not p["exclu"]
                ]
                for variante in matrice.variantes_du_groupe(groupe)
            },
        }
        for groupe in groupes_manquants
        if matrice.groupes[groupe].role != ROLE_FILTRE  # le coût ne change pas les scores
    ]
    return {
        "version_matrice": {"numero": None, "empreinte": None},  # rempli par le contrôleur
        "profil_connu": dict(profil),
        "groupes_utilises": [g for g in profil if matrice.groupes[g].role != ROLE_FILTRE],
        "groupes_manquants": groupes_manquants,
        "classement": libre,
        "classement_restreint": _classement(matrice, notation, profil, choisis),
        "famille_recommandee": _famille_recommandee(matrice, libre),
        "exclus": _exclusions(matrice, profil, tous),
        "scenarios": scenarios,
        "avertissements": [],
    }
