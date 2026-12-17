"""Fabriques de données de test : de petites matrices de production fictives.

La matrice ci-dessous n'est PAS la vraie matrice du projet : elle sert seulement à tester le code.
"""

from collections.abc import Callable
from pathlib import Path

from openpyxl import Workbook

from modules.matrice.chargeur import COLONNES

Feuilles = dict[str, list[list[object]]]


def feuilles_valides() -> Feuilles:
    # Même disposition que matrice_production_10.xlsx ; contenu inventé et réduit.
    return {
        "Version": [
            ["numero", "date", "fichier_source", "feuille_des_notes", "empreinte_source", "commentaire"],
            [1, "2026-12-17 10:00", "matrice_test.xlsx", "Scores", "0" * 64, None],
        ],
        "Notes": [
            ["Modele", "HIST_COURT", "HIST_LONG", "H_COURT", "H_LONG"],
            ["Naïf", 1, 0.25, 1, 0],
            ["ETS", 0.5, 1, 0.5, 0.5],
            ["LSTM", 0, 1, 0.25, 1],
        ],
        "Modeles": [
            ["Modele", "Famille", "Equivalence", "Libelle_fr", "Libelle_en", "Description_fr", "Description_en"],
            ["Naïf", "Référence", None, "Naïf", "Naive", None, None],
            ["ETS", "Statistique", None, "ETS", "ETS", None, None],
            ["LSTM", "DL", None, "LSTM", "LSTM", None, None],
        ],
        "Familles": [
            ["Famille", "Recommandable", "Libelle_fr", "Libelle_en"],
            ["Référence", "non", "Référence", None],
            ["Statistique", "oui", "Statistique", None],
            ["DL", "oui", "DL", None],
        ],
        "Groupes": [
            ["Groupe", "Role", "Poids", "Nature", "Ordre", "Libelle_fr", "Libelle_en"],
            ["H", "capital", 0.5, "tache", 2, "Horizon", None],
            ["HIST", "intermediaire", 0.5, "donnees", 1, "Longueur", None],
        ],
        "Variantes": [
            ["Code", "Groupe", "Libelle_fr", "Libelle_en", "Aide_fr", "Aide_en"],
            ["HIST_COURT", "HIST", "Historique court", None, "n < 100", None],
            ["HIST_LONG", "HIST", "Historique long", None, "n >= 2000", None],
            ["H_COURT", "H", "Horizon court", None, None, None],
            ["H_LONG", "H", "Horizon long", None, None, None],
        ],
        "Regles": [
            ["Modele", "Variante", "Type", "Note_fixee", "Raison_fr", "Raison_en"],
            ["LSTM", "HIST_COURT", "exclusion", 0, "Trop peu de données pour un réseau récurrent.", None],
            ["ETS", "H_LONG", "penalite", 0.25, "Horizon long : erreur croissante.", None],
        ],
        "Parametres": [["Cle", "Valeur"], ["taille_top", 3]],
    }


def ecrire(chemin: Path, modifier: Callable[[Feuilles], None] | None = None, feuilles: Feuilles | None = None) -> Path:
    feuilles = feuilles or feuilles_valides()
    if modifier:
        modifier(feuilles)
    classeur = Workbook()
    classeur.remove(classeur.active)
    for nom in COLONNES:
        if nom in feuilles:
            feuille = classeur.create_sheet(nom)
            for ligne in feuilles[nom]:
                feuille.append(ligne)
    classeur.save(chemin)
    return chemin


def feuilles_exemple_document() -> Feuilles:
    """Reprend l'« Exemple chiffré » du document « Scores S_cap et S_int » : modèles fictifs A, B, C,
    notes inventées par le document ; résultats attendus : C (0,827 ; 0,321), B (0,769 ; 0,821), A (0,769 ; 0,679)."""
    groupes = [  # (groupe, rôle, poids, nature, variantes)
        ("DYN", "capital", 0.20, "donnees", ["DYN_LIN", "DYN_NLIN"]),
        ("BRUIT", "capital", 0.15, "donnees", ["BRUIT_FAIBLE", "BRUIT_MOD"]),
        ("DIM", "capital", 0.15, "tache", ["DIM_UNI", "DIM_COV"]),
        ("H", "capital", 0.15, "tache", ["H_COURT", "H_LONG"]),
        ("HIST", "intermediaire", 0.10, "donnees", ["HIST_COURT", "HIST_LONG"]),
        ("SAIS", "intermediaire", 0.10, "donnees", ["SAIS_ABS", "SAIS_SIMPLE"]),
        ("TEND_I", "intermediaire", 0.04, "donnees", ["TEND_FAIBLE", "TEND_FORTE"]),
        ("TEND_N", "intermediaire", 0.04, "donnees", ["TEND_DET", "TEND_STO"]),
        ("CAL", "intermediaire", 0.04, "donnees", ["CAL_ABS", "CAL_PRES"]),
        ("COUT", "filtre", 0.03, "tache", ["COUT_FAIBLE", "COUT_FORT"]),
    ]
    codes = [v for *_, variantes in groupes for v in variantes]
    profil_notes = {  # notes du document sur les variantes du profil ; 0,5 ailleurs
        "A": {
            "DYN_NLIN": 1,
            "BRUIT_MOD": 0.5,
            "DIM_UNI": 1,
            "H_LONG": 0.5,
            "HIST_LONG": 1,
            "SAIS_SIMPLE": 0.5,
            "TEND_FAIBLE": 0.5,
            "TEND_STO": 0.5,
        },
        "B": {
            "DYN_NLIN": 0.25,
            "BRUIT_MOD": 1,
            "DIM_UNI": 1,
            "H_LONG": 1,
            "HIST_LONG": 0.5,
            "SAIS_SIMPLE": 1,
            "TEND_FAIBLE": 1,
            "TEND_STO": 1,
        },
        "C": {
            "DYN_NLIN": 1,
            "BRUIT_MOD": 1,
            "DIM_UNI": 1,
            "H_LONG": 0.25,
            "HIST_LONG": 0.25,
            "SAIS_SIMPLE": 0.25,
            "TEND_FAIBLE": 0.5,
            "TEND_STO": 0.5,
        },
    }
    feuilles = feuilles_valides()
    feuilles["Notes"] = [["Modele", *codes]] + [[m, *(n.get(c, 0.5) for c in codes)] for m, n in profil_notes.items()]
    feuilles["Modeles"] = [
        feuilles["Modeles"][0],
        ["A", "Statistique", None, "A", None, None, None],
        ["B", "ML", None, "B", None, None, None],
        ["C", "DL", None, "C", None, None, None],
    ]
    feuilles["Familles"].append(["ML", "oui", "ML", None])
    feuilles["Groupes"] = [feuilles["Groupes"][0]] + [
        [g, role, poids, nature, ordre, g, None] for ordre, (g, role, poids, nature, _) in enumerate(groupes, start=1)
    ]
    feuilles["Variantes"] = [feuilles["Variantes"][0]] + [
        [v, g, v, None, None, None] for g, *_, variantes in groupes for v in variantes
    ]
    feuilles["Regles"] = [feuilles["Regles"][0]]
    return feuilles
