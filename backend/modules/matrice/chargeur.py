"""Lecture du fichier de production de la matrice (8 feuilles, valeurs seules).

Disposition alignée sur matrice_production_10.xlsx. Elle est rassemblée ici (COLONNES), en un seul
endroit, pour être changée sans toucher au reste. Une colonne absente ne fait pas planter la lecture :
elle est signalée par les contrôles.
"""

import hashlib
from dataclasses import dataclass
from pathlib import Path

from openpyxl import load_workbook

# Feuille → (colonnes obligatoires, colonnes facultatives). Une cellule vide n'est une erreur que
# dans une colonne obligatoire. « Notes » : Modele puis un code de variante par colonne (toutes obligatoires).
COLONNES: dict[str, tuple[tuple[str, ...], tuple[str, ...]]] = {
    "Version": (("numero",), ("date", "fichier_source", "feuille_des_notes", "empreinte_source", "commentaire")),
    "Notes": (("Modele",), ()),
    "Modeles": (("Modele", "Famille"), ("Equivalence", "Libelle_fr", "Libelle_en", "Description_fr", "Description_en")),
    "Familles": (("Famille", "Recommandable"), ("Libelle_fr", "Libelle_en")),
    "Groupes": (("Groupe", "Role", "Poids", "Nature", "Ordre"), ("Libelle_fr", "Libelle_en")),
    "Variantes": (("Code", "Groupe"), ("Libelle_fr", "Libelle_en", "Aide_fr", "Aide_en")),
    "Regles": (("Modele", "Variante", "Type", "Note_fixee"), ("Raison_fr", "Raison_en")),
    "Parametres": (("Cle", "Valeur"), ()),
}
NATURES_GROUPE = ("donnees", "tache")
ROLES_GROUPE = ("capital", "intermediaire", "filtre")
TYPES_REGLE = ("exclusion", "penalite")
TAILLE_BLOC = 1 << 20


@dataclass(frozen=True)
class Libelles:
    fr: str | None
    en: str | None


@dataclass(frozen=True)
class Famille:
    code: str
    recommandable: bool
    libelles: Libelles


@dataclass(frozen=True)
class Modele:
    code: str
    famille: str
    equivalence: str | None
    libelles: Libelles


@dataclass(frozen=True)
class Groupe:
    code: str
    role: str
    poids: object  # nombre attendu ; vérifié par les contrôles
    nature: str
    ordre: object
    libelles: Libelles


@dataclass(frozen=True)
class Variante:
    code: str
    groupe: str
    libelles: Libelles
    aide: Libelles


@dataclass(frozen=True)
class Regle:
    modele: str
    variante: str
    type_regle: str
    note_fixee: object
    raison: Libelles


@dataclass(frozen=True)
class Matrice:
    """Contenu complet du fichier, en lecture seule, gardé en mémoire pendant toute la vie du serveur."""

    version: dict[str, object]
    notes: dict[str, dict[str, object]]  # modèle → code de variante → note
    modeles_detail: dict[str, Modele]
    familles_detail: dict[str, Famille]
    groupes: dict[str, Groupe]
    variantes: dict[str, Variante]
    regles: tuple[Regle, ...]
    parametres: dict[str, object]
    cellules_vides: tuple[str, ...]  # « Feuille!A1 » des cellules obligatoires laissées vides
    feuilles_manquantes: tuple[str, ...]
    colonnes_manquantes: tuple[str, ...]  # « Feuille.colonne »

    @property
    def modeles(self) -> tuple[str, ...]:
        return tuple(self.modeles_detail)

    @property
    def familles_modeles(self) -> dict[str, str]:
        return {m.code: m.famille for m in self.modeles_detail.values()}

    @property
    def familles(self) -> tuple[str, ...]:
        return tuple(self.familles_detail)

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


def _ou_rien(valeur: object) -> str | None:
    return _texte(valeur) or None


def _lettre(colonne: int) -> str:
    lettres = ""
    colonne += 1
    while colonne:
        colonne, reste = divmod(colonne - 1, 26)
        lettres = chr(65 + reste) + lettres
    return lettres


def _lignes(classeur, feuille: str, vides: list[str], absentes: list[str]) -> list[dict[str, object]]:
    """Lignes d'une feuille en dictionnaires ; chaque colonne connue est présente (None si absente du fichier)."""
    if feuille not in classeur.sheetnames:
        return []
    lignes = list(classeur[feuille].iter_rows(values_only=True))
    if not lignes:
        return []
    entetes = [_texte(v) for v in lignes[0]]
    obligatoires, facultatives = COLONNES[feuille]
    absentes += [f"{feuille}.{c}" for c in obligatoires if c not in entetes]
    # Dans Notes, toutes les colonnes (une par variante) sont obligatoires.
    a_remplir = set(entetes) if feuille == "Notes" else set(obligatoires)
    resultat = []
    for numero, ligne in enumerate(lignes[1:], start=2):
        if all(_texte(v) == "" for v in ligne):
            continue  # ligne entièrement vide : fin de tableau, pas une cellule manquante
        valeurs: dict[str, object] = dict.fromkeys((*obligatoires, *facultatives))
        for colonne, entete in enumerate(entetes):
            if not entete:
                continue
            valeur = ligne[colonne] if colonne < len(ligne) else None
            if _texte(valeur) == "" and entete in a_remplir:
                vides.append(f"{feuille}!{_lettre(colonne)}{numero}")
            valeurs[entete] = valeur
        resultat.append(valeurs)
    return resultat


def charger(chemin: Path) -> Matrice:
    if not chemin.is_file():
        raise FichierMatriceIllisible(f"Fichier de matrice introuvable : {chemin}")
    try:
        classeur = load_workbook(chemin, read_only=True, data_only=True)
    except Exception as erreur:  # openpyxl lève des erreurs variées pour un fichier abîmé
        raise FichierMatriceIllisible(f"Fichier de matrice illisible : {chemin} ({erreur})") from erreur
    try:
        vides: list[str] = []
        absentes: list[str] = []
        lignes = {feuille: _lignes(classeur, feuille, vides, absentes) for feuille in COLONNES}
        manquantes = tuple(f for f in COLONNES if f not in classeur.sheetnames)
    finally:
        classeur.close()

    notes = {}
    for ligne in lignes["Notes"]:
        modele = _texte(ligne.pop("Modele"))
        notes[modele] = ligne
    return Matrice(
        version=lignes["Version"][0] if lignes["Version"] else {},
        notes=notes,
        modeles_detail={
            _texte(ligne["Modele"]): Modele(
                _texte(ligne["Modele"]),
                _texte(ligne["Famille"]),
                _ou_rien(ligne["Equivalence"]),
                Libelles(_ou_rien(ligne["Libelle_fr"]), _ou_rien(ligne["Libelle_en"])),
            )
            for ligne in lignes["Modeles"]
        },
        familles_detail={
            _texte(ligne["Famille"]): Famille(
                _texte(ligne["Famille"]),
                _texte(ligne["Recommandable"]).lower() == "oui",
                Libelles(_ou_rien(ligne["Libelle_fr"]), _ou_rien(ligne["Libelle_en"])),
            )
            for ligne in lignes["Familles"]
        },
        groupes={
            _texte(ligne["Groupe"]): Groupe(
                _texte(ligne["Groupe"]),
                _texte(ligne["Role"]),
                ligne["Poids"],
                _texte(ligne["Nature"]),
                ligne["Ordre"],
                Libelles(_ou_rien(ligne["Libelle_fr"]), _ou_rien(ligne["Libelle_en"])),
            )
            for ligne in lignes["Groupes"]
        },
        variantes={
            _texte(ligne["Code"]): Variante(
                _texte(ligne["Code"]),
                _texte(ligne["Groupe"]),
                Libelles(_ou_rien(ligne["Libelle_fr"]), _ou_rien(ligne["Libelle_en"])),
                Libelles(_ou_rien(ligne["Aide_fr"]), _ou_rien(ligne["Aide_en"])),
            )
            for ligne in lignes["Variantes"]
        },
        regles=tuple(
            Regle(
                _texte(ligne["Modele"]),
                _texte(ligne["Variante"]),
                _texte(ligne["Type"]).lower(),
                ligne["Note_fixee"],
                Libelles(_ou_rien(ligne["Raison_fr"]), _ou_rien(ligne["Raison_en"])),
            )
            for ligne in lignes["Regles"]
        ),
        parametres={_texte(ligne["Cle"]): ligne["Valeur"] for ligne in lignes["Parametres"]},
        cellules_vides=tuple(vides),
        feuilles_manquantes=manquantes,
        colonnes_manquantes=tuple(absentes),
    )
