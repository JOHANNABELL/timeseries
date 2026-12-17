"""Fabriques de données de test : une petite matrice de production fictive et une notation factice.

La matrice ci-dessous n'est PAS la vraie matrice du projet : elle sert seulement à tester le code.
"""

from collections.abc import Callable
from pathlib import Path

from openpyxl import Workbook

from modules.matrice.chargeur import COLONNES, Matrice
from modules.matrice.moteur import Scores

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


def ecrire(chemin: Path, modifier: Callable[[Feuilles], None] | None = None) -> Path:
    feuilles = feuilles_valides()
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


class NotationFactice:
    """S_cap = somme des notes des variantes connues ; S_int = nombre de variantes connues notées 1.
    Formules arbitraires, uniquement pour tester l'ordre, le départage et les scénarios."""

    def noter(self, matrice: Matrice, modele: str, profil: dict[str, str]) -> Scores:
        notes = [float(matrice.notes[modele][v]) for v in profil.values()]  # type: ignore[arg-type]
        return Scores(s_cap=sum(notes), s_int=float(sum(1 for n in notes if n == 1)))
