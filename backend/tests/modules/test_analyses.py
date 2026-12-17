"""Analyses : lancement, contrôles du profil, historique, confidentialité, avis."""

from fastapi.testclient import TestClient

from main import create_app
from tests.conftest import creer_utilisateur, entete

API = "/api/v1/analyses"
MODELES = {"Naïf": True, "ETS": True, "LSTM": True}


def _lancer(client, entetes, **corps):
    return client.post(
        API, headers=entetes, json={"data_characteristics": {}, "task_characteristics": {}, "models": MODELES, **corps}
    )


def test_lancement_et_resultat_conforme(client, pro):
    reponse = _lancer(client, pro, data_characteristics={"HIST": "HIST_LONG"})
    assert reponse.status_code == 201, reponse.text
    corps = reponse.json()
    resultat = corps["result"]
    assert resultat["version_matrice"]["numero"] == 1
    assert len(resultat["version_matrice"]["empreinte"]) == 64
    assert resultat["groupes_manquants"] == ["H"]
    assert [c["modele"] for c in resultat["classement"]] == ["ETS", "LSTM", "Naïf"]
    assert resultat["classement"][2]["famille"] == "Référence"
    assert corps["matrix_version"]["number"] == 1
    assert corps["feedback"] is None


def test_caracteristique_ou_variante_inconnue(client, pro):
    reponse = _lancer(
        client,
        pro,
        data_characteristics={"HIST": "H_COURT", "BRUIT": "BRUIT_FORT"},
        task_characteristics={"HIST": "HIST_LONG"},
    )
    assert reponse.status_code == 422
    assert reponse.json()["error"]["fields"] == {
        "data_characteristics.HIST": "unknown_variant",
        "data_characteristics.BRUIT": "unknown_characteristic",
        "task_characteristics.HIST": "unknown_characteristic",
    }


def test_valeur_null_refusee(client, pro):
    reponse = _lancer(client, pro, data_characteristics={"HIST": None})
    assert reponse.status_code == 422
    assert reponse.json()["error"]["code"] == "VALIDATION_ERROR"


def test_modeles_tous_listes_et_au_moins_un(client, pro):
    assert _lancer(client, pro, models={"ETS": True}).json()["error"]["fields"] == {"models": "models_must_list_all"}
    aucun = {m: False for m in MODELES}
    assert _lancer(client, pro, models=aucun).json()["error"]["fields"] == {"models": "no_model_selected"}


def test_cle_inattendue_refusee(client, pro):
    reponse = _lancer(client, pro, report=True)
    assert reponse.status_code == 422


def test_connexion_obligatoire(client):
    reponse = client.post(API, json={"models": MODELES})
    assert reponse.status_code == 401


def test_historique_et_relance(client, pro):
    premiere = _lancer(client, pro, data_characteristics={"HIST": "HIST_LONG"}).json()
    relance = _lancer(
        client, pro, data_characteristics={"HIST": "HIST_COURT"}, source_analysis_id=premiere["analysis_id"]
    )
    assert relance.status_code == 201
    page = client.get(API, headers=pro, params={"page": 1, "page_size": 10}).json()
    assert page["total"] == 2
    assert page["items"][0]["source_analysis_id"] == premiere["analysis_id"]
    assert page["items"][0]["profile_summary"] == ["HIST_COURT"]
    assert client.get(f"{API}/{premiere['analysis_id']}", headers=pro).json()["data_characteristics"] == {
        "HIST": "HIST_LONG"
    }


def test_analyse_d_un_autre_repond_404(client, pro):
    a = _lancer(client, pro).json()["analysis_id"]
    creer_utilisateur("autre@exemple.org")
    autre = entete(client, "autre@exemple.org")
    assert client.get(f"{API}/{a}", headers=autre).status_code == 404
    assert _lancer(client, autre, source_analysis_id=a).status_code == 404
    assert client.patch(f"{API}/{a}/feedback", headers=autre, json={"useful": True}).status_code == 404


def test_avis(client, pro):
    a = _lancer(client, pro).json()["analysis_id"]
    ok = client.patch(
        f"{API}/{a}/feedback",
        headers=pro,
        json={"useful": True, "chosen_model": "other", "chosen_model_other": "Prophet"},
    )
    assert ok.status_code == 200
    assert ok.json()["chosen_model_other"] == "Prophet"
    assert client.get(f"{API}/{a}", headers=pro).json()["feedback"]["chosen_model"] == "other"

    sans_texte = client.patch(f"{API}/{a}/feedback", headers=pro, json={"chosen_model": "other"})
    assert sans_texte.json()["error"]["fields"] == {"chosen_model_other": "required"}
    inconnu = client.patch(f"{API}/{a}/feedback", headers=pro, json={"chosen_model": "Prophet"})
    assert inconnu.json()["error"]["fields"] == {"chosen_model": "unknown_model"}


def test_moteur_pas_pret_repond_503(pro):
    # Application sans notation branchée : c'est l'état actuel tant que S_cap et S_int ne sont pas définis.
    with TestClient(create_app()) as c:
        reponse = c.post(API, headers=pro, json={"models": MODELES})
    assert reponse.status_code == 503
    assert reponse.json()["error"]["code"] == "ENGINE_NOT_READY"


def test_suppression_du_compte_garde_les_analyses_anonymes(client, pro):
    _lancer(client, pro)
    mauvais = client.request("DELETE", "/api/v1/users/me", headers=pro, json={"password": "faux"})
    assert mauvais.status_code == 401
    ok = client.request("DELETE", "/api/v1/users/me", headers=pro, json={"password": "mot-de-passe-solide-123"})
    assert ok.status_code == 204
    from sqlalchemy import select

    from database import nouvelle_session
    from modules.analyses.model import Analyse

    with nouvelle_session() as db:
        assert db.scalars(select(Analyse.id_utilisateur)).all() == [None]
