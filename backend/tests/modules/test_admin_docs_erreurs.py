"""Administration, journal, avis sur la documentation, catalogue et format des erreurs."""

from tests.conftest import creer_utilisateur, entete

API = "/api/v1"


def test_catalogue_public(client):
    corps = client.get(f"{API}/catalog").json()
    assert corps["matrix_version"]["number"] == 1
    assert [g["key"] for g in corps["data_characteristics"]] == ["HIST"]
    assert [g["key"] for g in corps["task_characteristics"]] == ["H"]
    assert corps["data_characteristics"][0]["variants"][0] == {
        "code": "HIST_COURT",
        "label": {"fr": "Historique court", "en": None},
        "help": {"fr": "n < 100", "en": None},
    }
    assert corps["task_characteristics"][0]["role"] == "capital"
    naif = next(m for m in corps["models"] if m["key"] == "Naïf")
    assert naif["family"] == "Référence"
    assert {"key": "Référence", "recommendable": False, "label": {"fr": "Référence", "en": None}} in corps["families"]


def test_routes_admin_refusees_aux_professionnels(client, pro):
    for chemin in ("/admin/users", "/admin/journal", "/admin/matrix/versions"):
        reponse = client.get(f"{API}{chemin}", headers=pro)
        assert reponse.status_code == 403
        assert reponse.json()["error"]["code"] == "FORBIDDEN"


def test_changement_de_role_trace_dans_le_journal(client, admin):
    cible = creer_utilisateur("cible@exemple.org")
    session_cible = entete(client, "cible@exemple.org")
    reponse = client.patch(f"{API}/admin/users/{cible.id_utilisateur}/role", headers=admin, json={"role": "admin"})
    assert reponse.status_code == 200 and reponse.json()["role"] == "admin"
    # Les jetons de la cible sont invalidés : elle doit se reconnecter pour obtenir le nouveau rôle.
    assert client.get(f"{API}/users/me", headers=session_cible).status_code == 401

    journal = client.get(f"{API}/admin/journal", headers=admin).json()
    assert journal["total"] == 1
    entree = journal["items"][0]
    assert entree["action"] == "utilisateur.changement_role"
    assert entree["object"] == f"utilisateur:{cible.id_utilisateur}"
    assert entree["details"] == {"avant": {"role": "professional"}, "apres": {"role": "admin"}}


def test_un_admin_ne_retire_pas_son_propre_role(client, admin):
    moi = client.get(f"{API}/users/me", headers=admin).json()
    reponse = client.patch(f"{API}/admin/users/{moi['user_id']}/role", headers=admin, json={"role": "professional"})
    assert reponse.status_code == 409


def test_compte_auteur_du_journal_ne_peut_pas_etre_supprime(client, admin):
    cible = creer_utilisateur("cible@exemple.org")
    client.patch(f"{API}/admin/users/{cible.id_utilisateur}/role", headers=admin, json={"role": "admin"})
    reponse = client.request("DELETE", f"{API}/users/me", headers=admin, json={"password": "mot-de-passe-solide-123"})
    assert reponse.status_code == 409
    assert reponse.json()["error"]["code"] == "ACCOUNT_IN_JOURNAL"


def test_versions_de_la_matrice(client, admin):
    versions = client.get(f"{API}/admin/matrix/versions", headers=admin).json()
    assert len(versions) == 1 and versions[0]["in_production"] is True
    assert len(versions[0]["fingerprint"]) == 64


def test_avis_documentation(client):
    ok = client.post(
        f"{API}/docs/feedback", json={"page": "/docs/ARIMA-x?level=technical", "helpful": True, "level": "general"}
    )
    assert ok.status_code == 204  # aucune règle de format sur la route
    sans_page = client.post(f"{API}/docs/feedback", json={"helpful": True, "level": "general"})
    assert sans_page.json()["error"]["fields"] == {"page": "required"}
    page_vide = client.post(f"{API}/docs/feedback", json={"page": "   ", "helpful": True, "level": "general"})
    assert page_vide.json()["error"]["fields"] == {"page": "required"}
    trop_longue = client.post(
        f"{API}/docs/feedback", json={"page": "/" + "x" * 255, "helpful": True, "level": "general"}
    )
    assert trop_longue.json()["error"]["fields"] == {"page": "too_long"}
    mauvais_niveau = client.post(f"{API}/docs/feedback", json={"page": "/docs/tcn", "helpful": True, "level": "expert"})
    assert mauvais_niveau.json()["error"]["fields"] == {"level": "invalid"}


def test_avis_documentation_avec_commentaire(client):
    from sqlalchemy import select

    from database import nouvelle_session
    from modules.avis_documentation.model import AvisDocumentation

    corps = {"page": "/docs/tcn", "helpful": False, "level": "technical", "comment": "  Il manque un exemple.  "}
    assert client.post(f"{API}/docs/feedback", json=corps).status_code == 204
    assert client.post(f"{API}/docs/feedback", json={**corps, "comment": "   "}).status_code == 204
    trop_long = client.post(f"{API}/docs/feedback", json={**corps, "comment": "x" * 1001})
    assert trop_long.json()["error"]["fields"] == {"comment": "too_long"}
    with nouvelle_session() as db:
        lignes = db.execute(select(AvisDocumentation.page, AvisDocumentation.commentaire)).all()
    assert sorted(lignes, key=str) == sorted([("/docs/tcn", "Il manque un exemple."), ("/docs/tcn", None)], key=str)


def test_route_inconnue_et_identifiant_mal_forme(client, pro):
    reponse = client.get(f"{API}/analyses/pas-un-uuid", headers=pro)
    assert reponse.status_code == 422
    assert reponse.json()["error"]["fields"] == {"analysis_id": "invalid"}
