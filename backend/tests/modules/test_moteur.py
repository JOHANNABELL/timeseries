"""Moteur : S_cap, S_int, exclusions, regroupement, rangs, famille recommandée, scénarios.

Les valeurs de référence de l'exemple viennent du document « Scores S_cap et S_int » (exemple chiffré).
"""

import pytest

from modules.matrice import chargeur
from modules.matrice.moteur import NOTATION_MATRICE, recommander
from tests import fabriques

PROFIL_DOCUMENT = {
    "DYN": "DYN_NLIN",
    "BRUIT": "BRUIT_MOD",
    "DIM": "DIM_UNI",
    "H": "H_LONG",
    "HIST": "HIST_LONG",
    "SAIS": "SAIS_SIMPLE",
    "TEND_I": "TEND_FAIBLE",
    "TEND_N": "TEND_STO",
}  # CAL inconnu ; COUT inconnu


@pytest.fixture
def petite(tmp_path):
    # H capital (0,5) ; HIST intermédiaire (0,5) ; Naïf (Référence), ETS (Statistique), LSTM (DL).
    return chargeur.charger(fabriques.ecrire(tmp_path / "m.xlsx"))


@pytest.fixture
def document(tmp_path):
    return chargeur.charger(fabriques.ecrire(tmp_path / "doc.xlsx", feuilles=fabriques.feuilles_exemple_document()))


def _par_modele(places):
    return {m: p for p in places for m in p["modeles"]}


def test_exemple_chiffre_du_document(document):
    r = recommander(document, NOTATION_MATRICE, PROFIL_DOCUMENT, ["A", "B", "C"])
    places = _par_modele(r["classement"])
    assert places["C"]["s_cap"] == pytest.approx(0.5375 / 0.65)  # ≈ 0,827
    assert places["C"]["s_int"] == pytest.approx(0.09 / 0.28)  # ≈ 0,321
    assert places["B"]["s_cap"] == pytest.approx(0.50 / 0.65)  # ≈ 0,769
    assert places["B"]["s_int"] == pytest.approx(0.23 / 0.28)  # ≈ 0,821
    assert places["A"]["s_cap"] == pytest.approx(0.50 / 0.65)  # ≈ 0,769
    assert places["A"]["s_int"] == pytest.approx(0.19 / 0.28)  # ≈ 0,679 (CAL retiré du dénominateur)
    assert [p["modeles"] for p in r["classement"]] == [["C"], ["B"], ["A"]]
    assert [p["rang"] for p in r["classement"]] == [1, 2, 3]
    assert r["famille_recommandee"] == "DL"


def test_cout_n_entre_dans_aucun_score_ni_scenario(document):
    avec_cout = recommander(document, NOTATION_MATRICE, {**PROFIL_DOCUMENT, "COUT": "COUT_FAIBLE"}, ["A", "B", "C"])
    sans_cout = recommander(document, NOTATION_MATRICE, PROFIL_DOCUMENT, ["A", "B", "C"])
    assert avec_cout["classement"] == sans_cout["classement"]
    assert "COUT" not in avec_cout["groupes_utilises"]
    assert [s["groupe"] for s in sans_cout["scenarios"]] == ["CAL"]  # COUT manquant : pas de scénario


def test_caracteristique_inconnue_retiree_du_calcul(petite):
    r = recommander(petite, NOTATION_MATRICE, {"H": "H_LONG"}, ["Naïf", "ETS", "LSTM"])
    places = _par_modele(r["classement"])
    assert (places["LSTM"]["s_cap"], places["ETS"]["s_cap"], places["Naïf"]["s_cap"]) == (1, 0.5, 0)
    assert places["LSTM"]["s_int"] is None  # aucun groupe intermédiaire connu : pas de valeur inventée
    assert r["groupes_utilises"] == ["H"]
    assert r["groupes_manquants"] == ["HIST"]


def test_ordre_lexicographique_et_famille_recommandee(petite):
    # S_cap : Naïf 1, ETS 0,5, LSTM 0,25 ; S_int (HIST_LONG) : Naïf 0,25, ETS 1, LSTM 1.
    r = recommander(petite, NOTATION_MATRICE, {"H": "H_COURT", "HIST": "HIST_LONG"}, ["Naïf", "ETS", "LSTM"])
    assert [p["modeles"] for p in r["classement"]] == [["Naïf"], ["ETS"], ["LSTM"]]
    # Le Naïf est premier mais sa famille (Référence) n'est pas recommandable.
    assert r["famille_recommandee"] == "Statistique"


def test_exclusion_absente_du_libre_et_derniere_du_restreint(petite):
    r = recommander(petite, NOTATION_MATRICE, {"H": "H_LONG", "HIST": "HIST_COURT"}, ["ETS", "LSTM"])
    assert "LSTM" not in _par_modele(r["classement"])
    assert [p["modeles"] for p in r["classement_restreint"]] == [["ETS"], ["LSTM"]]
    dernier = r["classement_restreint"][-1]
    assert dernier["exclu"] is True and dernier["s_cap"] is None
    assert {(e["modele"], e["type"]) for e in r["exclus"]} == {("LSTM", "exclusion"), ("ETS", "penalite")}


def test_restreint_ne_garde_que_les_modeles_choisis(petite):
    r = recommander(petite, NOTATION_MATRICE, {"H": "H_LONG"}, ["Naïf", "ETS"])
    assert [p["modeles"] for p in r["classement_restreint"]] == [["ETS"], ["Naïf"]]
    assert len(r["classement"]) == 3


def test_meme_famille_et_memes_notes_partagent_une_place(tmp_path):
    def ajouter_gru(f):
        f["Notes"].append(["GRU", *f["Notes"][3][1:]])  # mêmes notes que LSTM
        f["Modeles"].append(["GRU", "DL", None, "GRU", None, None, None])

    matrice = chargeur.charger(fabriques.ecrire(tmp_path / "m.xlsx", ajouter_gru))
    r = recommander(matrice, NOTATION_MATRICE, {"H": "H_LONG"}, list(matrice.modeles))
    assert r["classement"][0]["modeles"] == ["GRU", "LSTM"]


def test_memes_scores_familles_differentes_meme_rang(petite):
    # HIST_LONG seul : ETS et LSTM ont tous deux S_int = 1, S_cap inconnu ; familles différentes.
    r = recommander(petite, NOTATION_MATRICE, {"HIST": "HIST_LONG"}, ["Naïf", "ETS", "LSTM"])
    assert [(p["modeles"], p["rang"]) for p in r["classement"]] == [(["ETS"], 1), (["LSTM"], 1), (["Naïf"], 3)]
    assert r["famille_recommandee"] is None  # S_cap inconnu pour tous


def test_scenario_par_groupe_manquant(petite):
    r = recommander(petite, NOTATION_MATRICE, {"HIST": "HIST_LONG"}, ["Naïf", "ETS", "LSTM"])
    (scenario,) = r["scenarios"]
    assert scenario["groupe"] == "H"
    assert scenario["si"]["H_COURT"][0] == ["Naïf"]
    assert scenario["si"]["H_LONG"][0] == ["LSTM"]


def test_profil_vide(petite):
    r = recommander(petite, NOTATION_MATRICE, {}, ["Naïf", "ETS", "LSTM"])
    assert all(p["s_cap"] is None and p["s_int"] is None and p["rang"] == 1 for p in r["classement"])
    assert set(r["groupes_manquants"]) == {"HIST", "H"}
