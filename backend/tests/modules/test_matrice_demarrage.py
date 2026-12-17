"""Contrôles de la matrice au démarrage. Un fichier valide est chargé ; une note à 0,3, une cellule vide
ou une autre empreinte le font refuser. Dans tous les cas, le serveur démarre (sans matrice si refusée)."""

import pytest
from fastapi.testclient import TestClient

from main import DemarrageRefuse, create_app, preparer_matrice
from modules.matrice import chargeur, verifications
from tests import fabriques
from tests.conftest import mettre_en_production


def test_fichier_valide_demarre(tmp_path):
    chemin = fabriques.ecrire(tmp_path / "m.xlsx")
    mettre_en_production(chemin)
    en_service = preparer_matrice(chemin, fabriques.NotationFactice())
    assert en_service.numero == 1
    assert en_service.empreinte == chargeur.empreinte(chemin)
    assert en_service.matrice.familles_modeles["Naïf"] == "Référence"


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


def test_le_serveur_demarre_sans_matrice_et_repond_503(caplog):
    # Base vide (aucune version en production) : la matrice est refusée, mais le serveur démarre.
    with TestClient(create_app(notation=fabriques.NotationFactice())) as client:
        assert client.get("/docs").status_code == 200
        reponse = client.get("/api/v1/catalog")
        assert reponse.status_code == 503
        assert reponse.json()["error"]["code"] == "MATRIX_NOT_LOADED"
        # Les routes sans matrice fonctionnent.
        assert client.post("/api/v1/auth/forgot-password", json={"email": "a@b.org"}).status_code == 202
    assert "Matrice non chargée" in caplog.text


def test_fichier_illisible_ne_bloque_pas(tmp_path):
    abime = tmp_path / "abime.xlsx"
    abime.write_bytes(b"pas un classeur")
    with pytest.raises(DemarrageRefuse, match="illisible"):
        preparer_matrice(abime, fabriques.NotationFactice())


@pytest.mark.parametrize(
    ("modifier", "attendu"),
    [
        (lambda f: f["Groupes"][1].__setitem__(2, 0.4), "somme des poids"),
        (
            lambda f: f["Regles"].append(["Prophet", "HIST_COURT", "exclusion", 0, "x", None]),
            "modèle inconnu : Prophet",
        ),
        (
            lambda f: f["Regles"].append(["ETS", "HIST_MOYEN", "exclusion", 0, "x", None]),
            "variante inconnue : HIST_MOYEN",
        ),
        (lambda f: f["Modeles"][2].__setitem__(1, "Hybride"), "famille Hybride"),
        (
            lambda f: f["Variantes"].append(["HIST_MOYEN", "HIST", "Moyen", None, None, None]),
            "HIST_MOYEN est dans Variantes mais pas dans Notes",
        ),
        (lambda f: f.pop("Parametres"), "Feuille absente : Parametres"),
        (lambda f: f["Version"][0].__setitem__(0, "num"), "Colonne absente : Version.numero"),
        (lambda f: f["Groupes"][1].__setitem__(1, "majeur"), "Rôle inconnu pour le groupe H"),
        (lambda f: f["Regles"][2].__setitem__(3, 0.3), "Note fixée non permise pour ETS / H_LONG"),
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
