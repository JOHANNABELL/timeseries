// Libellés des codes de la matrice (groupes, variantes, modèles, familles), lus dans le catalogue du serveur.
// Langue de l'interface d'abord, puis l'autre langue, puis le code lui-même : rien n'est inventé ici.
import { useTranslation } from 'react-i18next'
import type { Catalog, Labels } from '../api/types'
import { useData } from '../contexts/DataContext'

export function pickLabel(labels: Labels | undefined, language: string, fallback: string): string {
  if (!labels) return fallback
  const first = language === 'fr' ? labels.fr : labels.en
  return first || labels.fr || labels.en || fallback
}

/** « Longueur : court » → « court » (forme courte pour les boutons d'une ligne déjà titrée « Longueur »). */
export function shortLabel(label: string): string {
  const parts = label.split(' : ')
  return parts.length > 1 ? parts.slice(1).join(' : ') : label
}

export interface CatalogLabels {
  group: (key: string) => string
  variant: (code: string) => string
  variantShort: (code: string) => string
  help: (code: string) => string
  model: (key: string) => string
  family: (key: string) => string
}

export function catalogLabels(catalog: Catalog | null, language: string): CatalogLabels {
  const groups = [...(catalog?.data_characteristics ?? []), ...(catalog?.task_characteristics ?? [])]
  const variants = groups.flatMap((g) => g.variants)
  const find = <T extends { key?: string; code?: string }>(list: T[], id: string) =>
    list.find((item) => (item.key ?? item.code) === id)
  const variant = (code: string) => pickLabel(find(variants, code)?.label, language, code)
  return {
    group: (key) => pickLabel(find(groups, key)?.label, language, key),
    variant,
    variantShort: (code) => shortLabel(variant(code)),
    help: (code) => {
      const help = find(variants, code)?.help
      return help ? pickLabel(help, language, '') : ''
    },
    model: (key) => pickLabel(find(catalog?.models ?? [], key)?.label, language, key),
    family: (key) => pickLabel(find(catalog?.families ?? [], key)?.label, language, key),
  }
}

/** Libellés du catalogue déjà chargé (codes bruts tant qu'il ne l'est pas). */
export function useLabels(): CatalogLabels {
  const { i18n } = useTranslation()
  const { catalog } = useData()
  return catalogLabels(catalog, i18n.language)
}
