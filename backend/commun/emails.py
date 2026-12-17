"""Envoi des emails de compte (confirmation, réinitialisation), dans la langue de l'utilisateur.

Le contrat `Expediteur` a plusieurs implémentations interchangeables (principe de substitution) :
la console en développement, la mémoire dans les tests, SMTP en production.
"""

import json
import logging
import smtplib
from dataclasses import dataclass, field
from email.message import EmailMessage
from functools import lru_cache
from pathlib import Path
from typing import Protocol

from config import DOSSIER_BACKEND, Reglages

journal_technique = logging.getLogger("ts.emails")


@dataclass(frozen=True)
class Email:
    destinataire: str
    sujet: str
    texte: str


class Expediteur(Protocol):
    def envoyer(self, email: Email) -> None: ...


class ExpediteurConsole:
    """Développement : écrit l'email dans le journal technique, avec son lien."""

    def envoyer(self, email: Email) -> None:
        journal_technique.info("Email pour %s — %s\n%s", email.destinataire, email.sujet, email.texte)


@dataclass
class ExpediteurMemoire:
    """Tests : garde les emails pour qu'un test puisse les lire."""

    envoyes: list[Email] = field(default_factory=list)

    def envoyer(self, email: Email) -> None:
        self.envoyes.append(email)


class ExpediteurSmtp:
    """Production : envoie par SMTP avec STARTTLS."""

    def __init__(self, reglages: Reglages) -> None:
        self._r = reglages

    def envoyer(self, email: Email) -> None:
        message = EmailMessage()
        message["From"] = self._r.email_expediteur
        message["To"] = email.destinataire
        message["Subject"] = email.sujet
        message.set_content(email.texte)
        with smtplib.SMTP(self._r.smtp_hote, self._r.smtp_port, timeout=15) as serveur:
            serveur.starttls()
            if self._r.smtp_utilisateur:
                serveur.login(self._r.smtp_utilisateur, self._r.smtp_mot_de_passe)
            serveur.send_message(message)


def creer_expediteur(reglages: Reglages) -> Expediteur:
    return ExpediteurSmtp(reglages) if reglages.expediteur == "smtp" else ExpediteurConsole()


@lru_cache
def _textes(langue: str) -> dict:
    fichier = Path(DOSSIER_BACKEND / "textes" / f"{langue}.json")
    return json.loads(fichier.read_text(encoding="utf-8"))


def _email(type_email: str, langue: str, destinataire: str, lien: str) -> Email:
    textes = _textes(langue if langue in ("fr", "en") else "en")[type_email]
    return Email(destinataire, textes["sujet"], textes["texte"].format(lien=lien))


def email_confirmation(langue: str, destinataire: str, lien: str) -> Email:
    return _email("confirmation", langue, destinataire, lien)


def email_reinitialisation(langue: str, destinataire: str, lien: str) -> Email:
    return _email("reinitialisation", langue, destinataire, lien)
