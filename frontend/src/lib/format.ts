// Mise en forme pour l'affichage : dates, scores, libellés des clés renvoyées par l'API.
// Rien n'est calculé ici ; on traduit seulement les clés et les nombres reçus.
import type { TFunction } from 'i18next'

export function formatDate(iso: string, language: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export function formatScore(score: number, language: string): string {
  return new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(score)
}

/** Liste lisible : « A, B et C » / « A, B and C ». */
export function formatList(items: string[], language: string): string {
  return new Intl.ListFormat(language, { style: 'long', type: 'conjunction' }).format(items)
}

/** Libellé d'une variante : « low » → « Faible ». Clé inconnue des fichiers de textes : on la montre telle quelle. */
export function variantLabel(t: TFunction, variant: string): string {
  return t(`common.variants.${variant}`, { defaultValue: variant })
}

export function characteristicLabel(t: TFunction, key: string, fallback?: string): string {
  return t(`common.chars.${key}.label`, { defaultValue: fallback ?? key })
}

/** « noise.low » → « Bruit : faible » / « Noise: low » (ou seulement « Faible » si `short`). */
export function profileKeyLabel(t: TFunction, key: string, short = false): string {
  const [characteristic, variant] = key.split('.')
  const value = variantLabel(t, variant ?? '')
  return short
    ? value
    : t('common.key_value', { label: characteristicLabel(t, characteristic), value: value.toLowerCase() })
}
