"""Parcours du compte, de l'inscription à la réinitialisation du mot de passe."""

import re
from datetime import timedelta

from modules.auth import jetons, motdepasse
from tests.conftest import MOT_DE_PASSE, creer_utilisateur

API = "/api/v1"


def _jeton_du_dernier_email(expediteur) -> str:
    return re.search(r"token=([\w.\-]+)", expediteur.envoyes[-1].texte).group(1)


def _inscrire(client, email="nouveau@exemple.org", langue="fr"):
    return client.post(
        f"{API}/auth/signup",
        json={
            "email": email,
            "password": MOT_DE_PASSE,
            "password_confirmation": MOT_DE_PASSE,
            "consent": True,
            "language": langue,
        },
    )


def test_inscription_confirmation_connexion(client, expediteur):
    reponse = _inscrire(client)
    assert reponse.status_code == 201
    assert reponse.json()["email_confirmed"] is False
    assert "Confirmez" in expediteur.envoyes[-1].sujet  # email dans la langue choisie

    refus = client.post(f"{API}/auth/signin", json={"email": "nouveau@exemple.org", "password": MOT_DE_PASSE})
    assert refus.status_code == 403
    assert refus.json()["error"]["code"] == "EMAIL_NOT_CONFIRMED"

    confirme = client.post(f"{API}/auth/confirm-email", json={"token": _jeton_du_dernier_email(expediteur)})
    assert confirme.json() == {"email_confirmed": True}

    connexion = client.post(f"{API}/auth/signin", json={"email": "NOUVEAU@exemple.org", "password": MOT_DE_PASSE})
    assert connexion.status_code == 200
    corps = connexion.json()
    assert corps["token_type"] == "bearer" and corps["user"]["language"] == "fr"
    cookie = connexion.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "path=/api/v1/auth" in cookie

    moi = client.get(f"{API}/users/me", headers={"Authorization": f"Bearer {corps['access_token']}"})
    assert moi.json()["email"] == "nouveau@exemple.org"


def test_mot_de_passe_jamais_en_clair(client):
    _inscrire(client)
    from database import nouvelle_session
    from modules.utilisateurs.controller import trouver_par_email

    with nouvelle_session() as db:
        u = trouver_par_email(db, "nouveau@exemple.org")
        assert u.mot_de_passe_hache.startswith("$argon2id$")
        assert motdepasse.verifier(u.mot_de_passe_hache, MOT_DE_PASSE)


def test_raisons_de_refus_a_l_inscription(client):
    reponse = client.post(
        f"{API}/auth/signup",
        json={"email": "pas-un-email", "password": "court", "password_confirmation": "autre", "consent": False},
    )
    assert reponse.status_code == 422
    assert reponse.json()["error"] == {
        "code": "VALIDATION_ERROR",
        "message": "Some fields are not valid.",
        "fields": {
            "email": "email_invalid",
            "password": "password_too_short",
            "password_confirmation": "passwords_differ",
            "consent": "consent_required",
        },
    }


def test_email_deja_pris_quelle_que_soit_la_casse(client):
    _inscrire(client)
    reponse = _inscrire(client, email="Nouveau@Exemple.org")
    assert reponse.status_code == 409
    assert reponse.json()["error"]["code"] == "EMAIL_TAKEN"


def test_mauvais_mot_de_passe_et_email_inconnu_meme_reponse(client):
    creer_utilisateur()
    faux = client.post(f"{API}/auth/signin", json={"email": "pro@exemple.org", "password": "mauvais-mot-de-passe"})
    inconnu = client.post(f"{API}/auth/signin", json={"email": "personne@exemple.org", "password": MOT_DE_PASSE})
    assert faux.status_code == inconnu.status_code == 401
    assert faux.json() == inconnu.json()


def test_renouvellement_par_cookie(client):
    creer_utilisateur()
    client.post(f"{API}/auth/signin", json={"email": "pro@exemple.org", "password": MOT_DE_PASSE})
    reponse = client.post(f"{API}/auth/refresh")
    assert reponse.status_code == 200
    assert reponse.json()["access_token"]


def test_renouvellement_sans_cookie(client):
    reponse = client.post(f"{API}/auth/refresh")
    assert reponse.status_code == 401
    assert reponse.json()["error"]["code"] == "UNAUTHENTICATED"


def test_deconnexion_rend_les_jetons_invalides(client, pro):
    assert client.post(f"{API}/auth/signout", headers=pro).status_code == 204
    assert client.get(f"{API}/users/me", headers=pro).status_code == 401
    assert client.post(f"{API}/auth/refresh").status_code == 401


def test_jeton_d_un_autre_type_refuse(client):
    u = creer_utilisateur()
    jeton = jetons.creer(u.id_utilisateur, 0, jetons.TypeJeton.RENOUVELLEMENT, timedelta(minutes=5))
    assert client.get(f"{API}/users/me", headers={"Authorization": f"Bearer {jeton}"}).status_code == 401


def test_jeton_expire_refuse(client):
    u = creer_utilisateur()
    jeton = jetons.creer(u.id_utilisateur, 0, jetons.TypeJeton.ACCES, timedelta(seconds=-1))
    assert client.get(f"{API}/users/me", headers={"Authorization": f"Bearer {jeton}"}).status_code == 401


def test_mot_de_passe_oublie_et_reinitialisation(client, expediteur, pro):
    assert client.post(f"{API}/auth/forgot-password", json={"email": "pro@exemple.org"}).status_code == 202
    lien = _jeton_du_dernier_email(expediteur)
    nouveau = "un-tout-nouveau-mot-de-passe"
    corps = {"token": lien, "password": nouveau, "password_confirmation": nouveau}
    assert client.post(f"{API}/auth/reset-password", json=corps).status_code == 204

    # Le lien ne sert qu'une fois ; l'ancienne session est fermée ; le nouveau mot de passe marche.
    deuxieme = client.post(f"{API}/auth/reset-password", json=corps)
    assert deuxieme.status_code == 400 and deuxieme.json()["error"]["code"] == "TOKEN_INVALID"
    assert client.get(f"{API}/users/me", headers=pro).status_code == 401
    assert client.post(f"{API}/auth/signin", json={"email": "pro@exemple.org", "password": nouveau}).status_code == 200


def test_reponses_identiques_pour_un_email_inconnu(client, expediteur):
    assert client.post(f"{API}/auth/forgot-password", json={"email": "personne@exemple.org"}).status_code == 202
    assert client.post(f"{API}/auth/resend-confirmation", json={"email": "personne@exemple.org"}).status_code == 202
    assert expediteur.envoyes == []


def test_lien_de_confirmation_invalide(client):
    reponse = client.post(f"{API}/auth/confirm-email", json={"token": "n.importe.quoi"})
    assert reponse.status_code == 400
    assert reponse.json()["error"]["code"] == "TOKEN_INVALID"
