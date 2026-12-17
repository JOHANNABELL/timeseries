"""Lecture du fichier de production de la matrice (8 feuilles, valeurs seules).

PROVISOIRE : la disposition des colonnes ci-dessous (DISPOSITION) attend la spécification
définitive. Elle est rassemblée ici, en un seul endroit, pour être changée sans toucher au reste.
"""

import hashlib
from dataclasses import dataclass
from pathlib import Path

from openpyxl import load_workbook

# Feuille → colonnes attendues en ligne 1, dans cet ordre. « Notes » : Modele puis un code de variante par colonne.
DISPOSITION: dict[str, tuple[str, ...]] = {
    "Version": ("Cle", "Valeur"),
    "Notes": ("Modele",),
    "Modeles": ("Modele", "Famille"),
    "Familles": ("Famille",),
    "Groupes": ("Groupe", "Nature", "Poids"),
    "Variantes": ("Groupe", "Code", "Caracteristique"),
    "Regles": ("Modele", "Code", "Type", "Justification"),
    "Parametres": ("Cle", "Valeur"),
}
# Cellules qui peuvent rester vides : le Naïf n'a pas de famille (décision du projet).
CELLULES_FACULTATIVES = {("Modeles", "Famille")}
NATURES_GROUPE = ("donnees", "tache")
TYPES_REGLE = ("exclusion", "penalite")
TAILLE_BLOC = 1 << 20


@dataclass(frozen=True)
class Variante:
    groupe: str
    code: str
    caracteristique: str


@dataclass(frozen=True)
class Groupe:
    code: str
    nature: str
    poids: float


@dataclass(frozen=True)
class Regle:
    modele: str
    variante: str
    type_regle: str
    justification: str


@dataclass(frozen=True)
class Matrice:
    """Contenu complet du fichier, en lecture seule, gardé en mémoire pendant toute la vie du serveur."""

    version: dict[str, object]
    notes: dict[str, dict[str, object]]  # modèle → code de variante → note
    familles_modeles: dict[str, str | None]  # modèle → famille (None : sans famille)
    familles: tuple[str, ...]
    groupes: dict[str, Groupe]
    variantes: dict[str, Variante]
    regles: tuple[Regle, ...]
    parametres: dict[str, object]
    cellules_vides: tuple[str, ...]  # « Feuille!A1 » des cellules obligatoires laissées vides
    feuilles_manquantes: tuple[str, ...]

    @property
    def modeles(self) -> tuple[str, ...]:
        return tuple(self.familles_modeles)

    def variantes_du_groupe(self, groupe: str) -> tuple[str, ...]:
        return tuple(v.code for v in self.variantes.values() if v.groupe == groupe)


class FichierMatriceIllisible(Exception):
    pass


def empreinte(chemin: Path) -> str:
    """SHA-256 du fichier, lu par blocs."""
    calcul = hashlib.sha256()
    with chemin.open("rb") as fichier:
        while bloc := fichier.read(TAILLE_BLOC):
            calcul.update(bloc)
    return calcul.hexdigest()


def _texte(valeur: object) -> str:
    return "" if valeur is None else str(valeur).strip()


def _lignes(classeur, feuille: str, vides: list[str]) -> list[dict[str, object]]:
    """Lignes d'une feuille sous forme de dictionnaires ; note au passage les cellules obligatoires vides."""
    if feuille not in classeur.sheetnames:
        return []
    lignes = list(classeur[feuille].iter_rows(values_only=True))
    if not lignes:
        return []
    entetes = [_texte(v) for v in lignes[0]]
    resultat = []
    for numero, ligne in enumerate(lignes[1:], start=2):
        if all(v is None or _texte(v) == "" for v in ligne):
            continue  # ligne entièrement vide : fin de tableau, ce n'est pas une cellule manquante
        valeurs = {}
        for colonne, entete in enumerate(entetes):
            valeur = ligne[colonne] if colonne < len(ligne) else None
            if (valeur is None or _texte(valeur) == "") and (feuille, entete) not in CELLULES_FACULTATIVES:
                vides.append(f"{feuille}!{_lettre(colonne)}{numero}")
            valeurs[entete] = valeur
        resultat.append(valeurs)
    return resultat


def _lettre(colonne: int) -> str:
    lettres = ""
    colonne += 1
    while colonne:
        colonne, reste = divmod(colonne - 1, 26)
        lettres = chr(65 + reste) + lettres
    return lettres


def charger(chemin: Path) -> Matrice:
    if not chemin.is_file():
        raise FichierMatriceIllisible(f"Fichier de matrice introuvable : {chemin}")
    try:
        classeur = load_workbook(chemin, read_only=True, data_only=True)
    except Exception as erreur:  # openpyxl lève des erreurs variées pour un fichier abîmé
        raise FichierMatriceIllisible(f"Fichier de matrice illisible : {chemin} ({erreur})") from erreur
    try:
        vides: list[str] = []
        lignes = {feuille: _lignes(classeur, feuille, vides) for feuille in DISPOSITION}
        manquantes = tuple(f for f in DISPOSITION if f not in classeur.sheetnames)
    finally:
        classeur.close()

    notes = {}
    for ligne in lignes["Notes"]:
        modele = _texte(ligne.pop("Modele"))
        notes[modele] = ligne
    return Matrice(
        version={_texte(ligne["Cle"]): ligne["Valeur"] for ligne in lignes["Version"]},
        notes=notes,
        familles_modeles={_texte(ligne["Modele"]): (_texte(ligne["Famille"]) or None) for ligne in lignes["Modeles"]},
        familles=tuple(_texte(ligne["Famille"]) for ligne in lignes["Familles"]),
        groupes={
            _texte(ligne["Groupe"]): Groupe(_texte(ligne["Groupe"]), _texte(ligne["Nature"]), ligne["Poids"])  # type: ignore[arg-type]
            for ligne in lignes["Groupes"]
        },
        variantes={
            _texte(ligne["Code"]): Variante(
                _texte(ligne["Groupe"]), _texte(ligne["Code"]), _texte(ligne["Caracteristique"])
            )
            for ligne in lignes["Variantes"]
        },
        regles=tuple(
            Regle(
                _texte(ligne["Modele"]),
                _texte(ligne["Code"]),
                _texte(ligne["Type"]).lower(),
                _texte(ligne["Justification"]),
            )
            for ligne in lignes["Regles"]
        ),
        parametres={_texte(ligne["Cle"]): ligne["Valeur"] for ligne in lignes["Parametres"]},
        cellules_vides=tuple(vides),
        feuilles_manquantes=manquantes,
    )
