"""Parcours du compte : inscription, confirmation, connexion, renouvellement, mot de passe oublié."""

from dataclasses import dataclass

from email_validator import EmailNotValidError, validate_email
from sqlalchemy.orm import Session

from commun.emails import Expediteur, email_confirmation, email_reinitialisation
from commun.erreurs import ErreurMetier
from config import reglages
from modules.auth import jetons, motdepasse
from modules.auth.jetons import TypeJeton
from modules.utilisateurs import controller as utilisateurs
from modules.utilisateurs.model import Utilisateur

LONGUEUR_MIN_MOT_DE_PASSE = 12
LIEN_INVALIDE = ErreurMetier("TOKEN_INVALID", 400, "This link is not valid or has already been used.")
IDENTIFIANTS_FAUX = ErreurMetier("INVALID_CREDENTIALS", 401, "Email or password is incorrect.")
NON_CONNECTE = ErreurMetier("UNAUTHENTICATED", 401, "Authentication is required.")


@dataclass(frozen=True)
class SessionOuverte:
    """Ce que reçoit le client après connexion : jeton d'accès (corps) et jeton de renouvellement (cookie)."""

    utilisateur: Utilisateur
    jeton_acces: str
    jeton_renouvellement: str


def _champs_mot_de_passe(mot_de_passe: str, confirmation: str) -> dict[str, str]:
    champs = {}
    if len(mot_de_passe) < LONGUEUR_MIN_MOT_DE_PASSE:
        champs["password"] = "password_too_short"
    if mot_de_passe != confirmation:
        champs["password_confirmation"] = "passwords_differ"
    return champs


def _email_valide(email: str) -> str | None:
    try:
        return validate_email(email.strip(), check_deliverability=False).normalized
    except EmailNotValidError:
        return None


def _lien(chemin: str, jeton: str) -> str:
    return f"{reglages().url_frontend.rstrip('/')}{chemin}?token={jeton}"


def _envoyer_confirmation(expediteur: Expediteur, u: Utilisateur) -> None:
    jeton = jetons.creer(
        u.id_utilisateur, u.version_jetons, TypeJeton.CONFIRMATION, jetons.duree(TypeJeton.CONFIRMATION)
    )
    expediteur.envoyer(email_confirmation(u.langue, u.email, _lien("/confirm-email", jeton)))


def inscrire(
    db: Session,
    expediteur: Expediteur,
    email: str,
    mot_de_passe: str,
    confirmation: str,
    consentement: bool,
    langue: str,
) -> Utilisateur:
    champs = _champs_mot_de_passe(mot_de_passe, confirmation)
    email_normalise = _email_valide(email)
    if email_normalise is None or len(email_normalise) > 254:
        champs["email"] = "email_invalid"
    if not consentement:
        champs["consent"] = "consent_required"
    if champs:
        raise ErreurMetier("VALIDATION_ERROR", 422, "Some fields are not valid.", champs)
    if utilisateurs.trouver_par_email(db, email_normalise) is not None:
        raise ErreurMetier("EMAIL_TAKEN", 409, "An account already uses this email.")
    utilisateur = Utilisateur(
        email=email_normalise,
        mot_de_passe_hache=motdepasse.hacher(mot_de_passe),
        langue=langue,
        consentement=True,
    )
    db.add(utilisateur)
    db.flush()
    db.refresh(utilisateur)
    _envoyer_confirmation(expediteur, utilisateur)
    return utilisateur


def confirmer_email(db: Session, jeton: str) -> None:
    try:
        contenu = jetons.lire(jeton, TypeJeton.CONFIRMATION)
    except jetons.JetonInvalide:
        raise LIEN_INVALIDE from None
    utilisateur = db.get(Utilisateur, contenu.id_utilisateur)
    if utilisateur is None or utilisateur.version_jetons != contenu.version_jetons:
        raise LIEN_INVALIDE
    utilisateur.compte_confirme = True


def renvoyer_confirmation(db: Session, expediteur: Expediteur, email: str) -> None:
    """Même réponse que l'email existe ou non : on ne révèle pas quels comptes existent."""
    utilisateur = utilisateurs.trouver_par_email(db, email)
    if utilisateur is not None and not utilisateur.compte_confirme:
        _envoyer_confirmation(expediteur, utilisateur)


def _ouvrir_session(utilisateur: Utilisateur) -> SessionOuverte:
    return SessionOuverte(
        utilisateur,
        jetons.creer(
            utilisateur.id_utilisateur, utilisateur.version_jetons, TypeJeton.ACCES, jetons.duree(TypeJeton.ACCES)
        ),
        jetons.creer(
            utilisateur.id_utilisateur,
            utilisateur.version_jetons,
            TypeJeton.RENOUVELLEMENT,
            jetons.duree(TypeJeton.RENOUVELLEMENT),
        ),
    )


def connecter(db: Session, email: str, mot_de_passe: str) -> SessionOuverte:
    utilisateur = utilisateurs.trouver_par_email(db, email)
    if utilisateur is None:
        motdepasse.verifier(motdepasse.HACHE_LEURRE, mot_de_passe)  # même durée qu'un mauvais mot de passe
        raise IDENTIFIANTS_FAUX
    if not motdepasse.verifier(utilisateur.mot_de_passe_hache, mot_de_passe):
        raise IDENTIFIANTS_FAUX
    if not utilisateur.compte_confirme:
        raise ErreurMetier("EMAIL_NOT_CONFIRMED", 403, "Please confirm your email before signing in.")
    return _ouvrir_session(utilisateur)


def renouveler(db: Session, jeton_renouvellement: str | None) -> SessionOuverte:
    if not jeton_renouvellement:
        raise NON_CONNECTE
    try:
        contenu = jetons.lire(jeton_renouvellement, TypeJeton.RENOUVELLEMENT)
    except jetons.JetonInvalide:
        raise NON_CONNECTE from None
    utilisateur = db.get(Utilisateur, contenu.id_utilisateur)
    if utilisateur is None or utilisateur.version_jetons != contenu.version_jetons:
        raise NON_CONNECTE
    return _ouvrir_session(utilisateur)


def deconnecter_partout(db: Session, utilisateur: Utilisateur) -> None:
    """Rend invalides tous les jetons de l'utilisateur, sur tous ses appareils."""
    utilisateur.version_jetons += 1


def oublier_mot_de_passe(db: Session, expediteur: Expediteur, email: str) -> None:
    utilisateur = utilisateurs.trouver_par_email(db, email)
    if utilisateur is None:
        return
    jeton = jetons.creer(
        utilisateur.id_utilisateur,
        utilisateur.version_jetons,
        TypeJeton.REINITIALISATION,
        jetons.duree(TypeJeton.REINITIALISATION),
    )
    expediteur.envoyer(email_reinitialisation(utilisateur.langue, utilisateur.email, _lien("/reset-password", jeton)))


def reinitialiser(db: Session, jeton: str, mot_de_passe: str, confirmation: str) -> None:
    champs = _champs_mot_de_passe(mot_de_passe, confirmation)
    if champs:
        raise ErreurMetier("VALIDATION_ERROR", 422, "Some fields are not valid.", champs)
    try:
        contenu = jetons.lire(jeton, TypeJeton.REINITIALISATION)
    except jetons.JetonInvalide:
        raise LIEN_INVALIDE from None
    utilisateur = db.get(Utilisateur, contenu.id_utilisateur)
    if utilisateur is None or utilisateur.version_jetons != contenu.version_jetons:
        raise LIEN_INVALIDE
    utilisateur.mot_de_passe_hache = motdepasse.hacher(mot_de_passe)
    # Le lien ne sert qu'une fois, et toutes les sessions ouvertes sont fermées.
    utilisateur.version_jetons += 1
    # Ouvrir le lien reçu par email prouve aussi l'adresse.
    utilisateur.compte_confirme = True
