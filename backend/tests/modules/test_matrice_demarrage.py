"""Démarrage : un fichier valide démarre ; une note à 0,3, une cellule vide ou une autre empreinte l'empêchent."""

import pytest
from fastapi.testclient import TestClient

from main import DemarrageRefuse, create_app, preparer_matrice
from modules.matrice import chargeur, verifications
from tests import fabriques
from tests.conftest import mettre_en_production


def _demarrer() -> None:
    with TestClient(create_app(notation=fabriques.NotationFactice())):
        pass


def test_fichier_valide_demarre(tmp_path):
    chemin = fabriques.ecrire(tmp_path / "m.xlsx")
    mettre_en_production(chemin)
    en_service = preparer_matrice(chemin, fabriques.NotationFactice())
    assert en_service.numero == 1
    assert en_service.empreinte == chargeur.empreinte(chemin)
    assert en_service.matrice.familles_modeles["Naïf"] is None


def test_application_demarre_avec_le_fichier_configure(client):
    assert client.get("/api/v1/catalog").status_code == 200


def test_note_a_0_3_refuse_le_demarrage(tmp_path):
    chemin = fabriques.ecrire(tmp_path / "m.xlsx", lambda f: f["Notes"][1].__setitem__(1, 0.3))
    mettre_en_production(chemin)
    with pytest.raises(DemarrageRefuse, match=r"Note non permise pour Naïf / HIST_COURT : 0\.3"):
        preparer_matrice(chemin, fabriques.NotationFactice())


def test_cellule_vide_refuse_le_demarrage(tmp_path):
    chemin = fabriques.ecrire(tmp_path / "m.xlsx", lambda f: f["Notes"][2].__setitem__(3, None))
    mettre_en_production(chemin)
    with pytest.raises(DemarrageRefuse, match=r"Cellule vide : Notes!D3"):
        preparer_matrice(chemin, fabriques.NotationFactice())


def test_empreinte_differente_refuse_le_demarrage(tmp_path):
    ancien = fabriques.ecrire(tmp_path / "ancien.xlsx")
    mettre_en_production(ancien)
    nouveau = fabriques.ecrire(tmp_path / "nouveau.xlsx", lambda f: f["Notes"][1].__setitem__(1, 0.5))
    with pytest.raises(DemarrageRefuse, match="empreinte du fichier"):
        preparer_matrice(nouveau, fabriques.NotationFactice())


def test_sans_version_en_production_refuse_le_demarrage(tmp_path):
    chemin = fabriques.ecrire(tmp_path / "m.xlsx")
    with pytest.raises(DemarrageRefuse, match="Aucune version"):
        preparer_matrice(chemin, fabriques.NotationFactice())


def test_fichier_absent_refuse_le_demarrage(tmp_path):
    with pytest.raises(DemarrageRefuse, match="introuvable"):
        preparer_matrice(tmp_path / "absent.xlsx", fabriques.NotationFactice())


def test_le_serveur_lui_meme_refuse_de_demarrer():
    # Base vide (aucune version en production) : le cycle de vie de l'application lève l'erreur.
    with pytest.raises(DemarrageRefuse):
        _demarrer()


@pytest.mark.parametrize(
    ("modifier", "attendu"),
    [
        (lambda f: f["Groupes"][1].__setitem__(2, 0.4), "somme des poids"),
        (lambda f: f["Regles"].append(["Prophet", "HIST_COURT", "Exclusion", "x"]), "modèle inconnu : Prophet"),
        (lambda f: f["Regles"].append(["ETS", "HIST_MOYEN", "Exclusion", "x"]), "variante inconnue : HIST_MOYEN"),
        (lambda f: f["Modeles"][2].__setitem__(1, "Référence"), "famille Référence"),
        (
            lambda f: f["Variantes"].append(["HIST", "HIST_MOYEN", "Moyen"]),
            "HIST_MOYEN est dans Variantes mais pas dans Notes",
        ),
        (lambda f: f.pop("Parametres"), "Feuille absente : Parametres"),
    ],
)
def test_chaque_regle_de_controle(tmp_path, modifier, attendu):
    matrice = chargeur.charger(fabriques.ecrire(tmp_path / "m.xlsx", modifier))
    assert any(attendu in e for e in verifications.verifier(matrice))


def test_toutes_les_erreurs_sont_listees_d_un_coup(tmp_path):
    def deux_erreurs(f):
        f["Notes"][1][1] = 0.3
        f["Notes"][2][3] = None

    matrice = chargeur.charger(fabriques.ecrire(tmp_path / "m.xlsx", deux_erreurs))
    assert len(verifications.verifier(matrice)) == 2


def test_matrice_valide_sans_erreur(tmp_path):
    assert verifications.verifier(chargeur.charger(fabriques.ecrire(tmp_path / "m.xlsx"))) == []
