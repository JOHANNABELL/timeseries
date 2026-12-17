"""Hachage des mots de passe avec Argon2id (réglages par défaut de argon2-cffi)."""

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

_hacheur = PasswordHasher()


def hacher(mot_de_passe: str) -> str:
    return _hacheur.hash(mot_de_passe)


def verifier(hache: str, mot_de_passe: str) -> bool:
    try:
        return _hacheur.verify(hache, mot_de_passe)
    except (VerificationError, InvalidHashError):
        return False


# Haché de référence : on le vérifie quand l'email est inconnu, pour que la réponse prenne
# le même temps qu'un mauvais mot de passe (on ne révèle pas quels emails existent).
HACHE_LEURRE = hacher("mot-de-passe-leurre-jamais-utilise")
