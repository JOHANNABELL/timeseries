"""Le contrat versionné (contrat/openapi.json) doit être exactement celui que produit le code."""

import importlib.util

from config import DOSSIER_BACKEND


def _module_export():
    spec = importlib.util.spec_from_file_location(
        "exporter_openapi", DOSSIER_BACKEND / "scripts" / "exporter_openapi.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_contrat_a_jour():
    export = _module_export()
    attendu = export.texte_openapi()
    assert export.CHEMIN.read_text(encoding="utf-8") == attendu, (
        "Le contrat a changé : lancer « python scripts/exporter_openapi.py » et relire la différence."
    )


def test_chaque_route_declare_sa_reponse():
    contrat = _module_export().create_app().openapi()
    for chemin, operations in contrat["paths"].items():
        for methode, operation in operations.items():
            codes = set(operation["responses"])
            assert codes - {"4XX"}, f"{methode.upper()} {chemin} ne déclare pas sa réponse"
