import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

/** Met à jour le titre de l'onglet : « Page · Time Series ». */
export function useDocumentTitle(title: string): void {
  const { t } = useTranslation()
  useEffect(() => {
    const brand = t('common.brand')
    document.title = title && title !== brand ? `${title} · ${brand}` : brand
  }, [title, t])
}
