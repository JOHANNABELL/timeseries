"""Fabriques de données de test : une petite matrice de production fictive et une notation factice.

La matrice ci-dessous n'est PAS la vraie matrice du projet : elle sert seulement à tester le code.
"""

from collections.abc import Callable
from pathlib import Path

from openpyxl import Workbook

from modules.matrice.chargeur import DISPOSITION, Matrice
from modules.matrice.moteur import Scores

Feuilles = dict[str, list[list[object]]]


def feuilles_valides() -> Feuilles:
    return {
        "Version": [["Cle", "Valeur"], ["numero", 1], ["feuille_notes", "Scores"]],
        "Notes": [
            ["Modele", "HIST_COURT", "HIST_LONG", "H_COURT", "H_LONG"],
            ["Naïf", 1, 0.25, 1, 0],
            ["ETS", 0.5, 1, 0.5, 0.5],
            ["LSTM", 0, 1, 0.25, 1],
        ],
        "Modeles": [["Modele", "Famille"], ["Naïf", None], ["ETS", "Statistique"], ["LSTM", "DL"]],
        "Familles": [["Famille"], ["Statistique"], ["ML"], ["DL"]],
        "Groupes": [["Groupe", "Nature", "Poids"], ["HIST", "donnees", 0.5], ["H", "tache", 0.5]],
        "Variantes": [
            ["Groupe", "Code", "Caracteristique"],
            ["HIST", "HIST_COURT", "Historique court"],
            ["HIST", "HIST_LONG", "Historique long"],
            ["H", "H_COURT", "Horizon court"],
            ["H", "H_LONG", "Horizon long"],
        ],
        "Regles": [
            ["Modele", "Code", "Type", "Justification"],
            ["LSTM", "HIST_COURT", "Exclusion", "Trop peu de données pour un réseau récurrent."],
            ["ETS", "H_LONG", "Penalite", "Horizon long : erreur croissante."],
        ],
        "Parametres": [["Cle", "Valeur"], ["rho", 0.5]],
    }


def ecrire(chemin: Path, modifier: Callable[[Feuilles], None] | None = None) -> Path:
    feuilles = feuilles_valides()
    if modifier:
        modifier(feuilles)
    classeur = Workbook()
    classeur.remove(classeur.active)
    for nom in DISPOSITION:
        if nom in feuilles:
            feuille = classeur.create_sheet(nom)
            for ligne in feuilles[nom]:
                feuille.append(ligne)
    classeur.save(chemin)
    return chemin


class NotationFactice:
    """S_cap = somme des notes des variantes connues ; S_int = nombre de variantes connues notées 1.
    Formules arbitraires, uniquement pour tester l'ordre, le départage et les scénarios."""

    def noter(self, matrice: Matrice, modele: str, profil: dict[str, str]) -> Scores:
        notes = [float(matrice.notes[modele][v]) for v in profil.values()]  # type: ignore[arg-type]
        return Scores(s_cap=sum(notes), s_int=float(sum(1 for n in notes if n == 1)))
