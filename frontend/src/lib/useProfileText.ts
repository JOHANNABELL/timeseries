import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useData } from '../contexts/DataContext'
import { useLabels } from './labels'

/** Résumé d'un profil : ["BRUIT_FAIBLE", "H_COURT"] → « faible · court » (libellés du catalogue, sinon les codes). */
export function useProfileText(): (codes: string[]) => string {
  const { loadCatalog } = useData()
  const labels = useLabels()
  useEffect(() => {
    // Sans catalogue (matrice non chargée), les codes s'affichent tels quels.
    loadCatalog().catch(() => undefined)
  }, [loadCatalog])
  return (codes) => codes.map(labels.variantShort).join(' · ')
}

/** Modèles qui partagent une place : « LightGBM ou XGBoost » / « LightGBM or XGBoost ». */
export function formatOr(items: string[], language: string): string {
  return new Intl.ListFormat(language, { style: 'long', type: 'disjunction' }).format(items)
}

/** Première place d'une analyse : « LightGBM ou XGBoost », ou « — » si aucun modèle n'est classé. */
export function useFirstPlace(): (models: string[]) => string {
  const { i18n } = useTranslation()
  const labels = useLabels()
  return (models) => (models.length ? formatOr(models.map(labels.model), i18n.language) : '—')
}
