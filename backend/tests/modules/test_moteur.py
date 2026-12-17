"""Moteur : ordre S_cap puis S_int, exclusions, groupes manquants et scénarios (notation factice)."""

import pytest

from modules.matrice import chargeur, moteur
from tests import fabriques

TOUS = ["Naïf", "ETS", "LSTM"]


@pytest.fixture
def matrice(tmp_path):
    return chargeur.charger(fabriques.ecrire(tmp_path / "m.xlsx"))


def test_classement_par_s_cap(matrice):
    r = moteur.recommander(matrice, fabriques.NotationFactice(), {"HIST": "HIST_LONG", "H": "H_LONG"}, TOUS)
    assert [c["modele"] for c in r["classement"]] == ["LSTM", "ETS", "Naïf"]
    assert r["groupes_manquants"] == []
    assert r["scenarios"] == []


def test_egalite_complete_garde_l_ordre_de_la_matrice(matrice):
    # HIST_LONG : ETS et LSTM ont tous deux la note 1, donc S_cap et S_int égaux.
    r = moteur.recommander(matrice, fabriques.NotationFactice(), {"HIST": "HIST_LONG"}, ["ETS", "LSTM"])
    assert [c["modele"] for c in r["classement"]] == ["ETS", "LSTM"]


class NotationEgaliteCap:
    def noter(self, matrice, modele, profil):
        return moteur.Scores(s_cap=1.0, s_int={"Naïf": 0.1, "ETS": 0.9, "LSTM": 0.5}[modele])


def test_s_int_departage_a_s_cap_egal(matrice):
    r = moteur.recommander(matrice, NotationEgaliteCap(), {"HIST": "HIST_LONG"}, TOUS)
    assert [c["modele"] for c in r["classement"]] == ["ETS", "LSTM", "Naïf"]


def test_exclusion_retire_le_modele_et_penalite_est_signalee(matrice):
    r = moteur.recommander(matrice, fabriques.NotationFactice(), {"HIST": "HIST_COURT", "H": "H_LONG"}, TOUS)
    assert "LSTM" not in [c["modele"] for c in r["classement"]]
    types = {(e["modele"], e["type"]) for e in r["exclus"]}
    assert types == {("LSTM", "exclusion"), ("ETS", "penalite")}


def test_pas_de_valeur_par_defaut_et_un_scenario_par_groupe_manquant(matrice):
    r = moteur.recommander(matrice, fabriques.NotationFactice(), {"HIST": "HIST_LONG"}, TOUS)
    assert r["profil_connu"] == {"HIST": "HIST_LONG"}
    assert r["groupes_manquants"] == ["H"]
    assert [s["groupe"] for s in r["scenarios"]] == ["H"]
    assert set(r["scenarios"][0]["si"]) == {"H_COURT", "H_LONG"}
    assert r["scenarios"][0]["si"]["H_LONG"][0] == "LSTM"


def test_profil_vide(matrice):
    r = moteur.recommander(matrice, fabriques.NotationFactice(), {}, TOUS)
    assert set(r["groupes_manquants"]) == {"HIST", "H"}
    assert [c["s_cap"] for c in r["classement"]] == [0, 0, 0]


def test_notation_en_attente_refuse_de_calculer(matrice):
    with pytest.raises(moteur.NotationPasPrete):
        moteur.recommander(matrice, moteur.NOTATION_EN_ATTENTE, {"HIST": "HIST_LONG"}, TOUS)
