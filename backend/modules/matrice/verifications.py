"""Contrôles faits au démarrage. Toutes les erreurs sont renvoyées d'un coup, pour tout corriger en une fois."""

import math

from modules.matrice.chargeur import NATURES_GROUPE, ROLES_GROUPE, TYPES_REGLE, Matrice

NOTES_PERMISES = (0, 0.25, 0.5, 1)
TOLERANCE_POIDS = 1e-9


def _est_note_permise(valeur: object) -> bool:
    if isinstance(valeur, bool) or not isinstance(valeur, int | float):
        return False
    return any(math.isclose(valeur, permise, abs_tol=1e-12) for permise in NOTES_PERMISES)


def verifier(matrice: Matrice) -> list[str]:
    erreurs: list[str] = []

    erreurs += [f"Feuille absente : {f}." for f in matrice.feuilles_manquantes]
    erreurs += [f"Colonne absente : {c}." for c in matrice.colonnes_manquantes]
    numero = matrice.version.get("numero")
    if matrice.version and (isinstance(numero, bool) or not isinstance(numero, int) or numero < 1):
        erreurs.append(f"Version : le numéro doit être un entier ≥ 1 (lu : {numero!r}).")

    # Aucune cellule vide dans les colonnes obligatoires (libellés, aides et descriptions peuvent rester vides)
    erreurs += [f"Cellule vide : {c}." for c in matrice.cellules_vides]

    # Notes dans {0 ; 0,25 ; 0,5 ; 1}
    for modele, notes in matrice.notes.items():
        for code, note in notes.items():
            if note is not None and not _est_note_permise(note):
                erreurs.append(f"Note non permise pour {modele} / {code} : {note!r} (permises : 0 ; 0,25 ; 0,5 ; 1).")

    # Chaque code de variante présent dans Notes et dans Variantes
    codes_notes = {code for notes in matrice.notes.values() for code in notes}
    for code in sorted(codes_notes - set(matrice.variantes)):
        erreurs.append(f"Le code {code} est dans Notes mais pas dans Variantes.")
    for code in sorted(set(matrice.variantes) - codes_notes):
        erreurs.append(f"Le code {code} est dans Variantes mais pas dans Notes.")

    # Les modèles de Notes et de Modeles sont les mêmes
    for modele in sorted(set(matrice.notes) ^ set(matrice.familles_modeles)):
        erreurs.append(f"Le modèle {modele} doit être à la fois dans Notes et dans Modeles.")

    # Chaque variante appartient à un groupe connu ; chaque groupe a une nature connue
    for variante in matrice.variantes.values():
        if variante.groupe not in matrice.groupes:
            erreurs.append(f"La variante {variante.code} vise un groupe inconnu : {variante.groupe}.")
    for groupe in matrice.groupes.values():
        if groupe.nature not in NATURES_GROUPE:
            erreurs.append(f"Nature inconnue pour le groupe {groupe.code} : {groupe.nature!r}.")
        if groupe.role not in ROLES_GROUPE:
            erreurs.append(f"Rôle inconnu pour le groupe {groupe.code} : {groupe.role!r}.")

    # Somme des poids = 1
    poids = [g.poids for g in matrice.groupes.values()]
    if not all(isinstance(p, int | float) and not isinstance(p, bool) for p in poids):
        erreurs.append("Chaque poids de groupe doit être un nombre.")
    elif not math.isclose(sum(poids), 1.0, abs_tol=TOLERANCE_POIDS):
        erreurs.append(f"La somme des poids vaut {sum(poids)!r}, elle doit valoir 1.")

    # Chaque règle vise un modèle et une variante qui existent
    for regle in matrice.regles:
        if regle.modele not in matrice.familles_modeles:
            erreurs.append(f"Une règle vise un modèle inconnu : {regle.modele}.")
        if regle.variante not in matrice.variantes:
            erreurs.append(f"Une règle vise une variante inconnue : {regle.variante}.")
        if not _est_note_permise(regle.note_fixee):
            erreurs.append(f"Note fixée non permise pour {regle.modele} / {regle.variante} : {regle.note_fixee!r}.")
        if regle.type_regle not in TYPES_REGLE:
            erreurs.append(f"Type de règle inconnu pour {regle.modele} / {regle.variante} : {regle.type_regle!r}.")

    # Chaque famille citée dans Modeles existe dans Familles
    for modele, famille in matrice.familles_modeles.items():
        if famille not in matrice.familles:
            erreurs.append(f"La famille {famille} du modèle {modele} n'existe pas dans Familles.")

    return erreurs
