// Pastilles de famille et de niveau de preuve, aux couleurs des maquettes.
import { useTranslation } from 'react-i18next'
import type { EvidenceLevel, Family } from '../../api/types'
import { cx } from '../../lib/cx'

const familyStyle: Record<Family, string> = {
  statistical: 'bg-stat-soft text-stat',
  machine_learning: 'bg-warning-soft text-warning-text',
  deep_learning: 'bg-wine-soft text-wine-dark',
}

const evidenceStyle: Record<EvidenceLevel, string> = {
  good_idea: 'bg-linen text-text-soft',
  good_practice: 'bg-success-soft text-success',
  local_best_practice: 'bg-success text-white',
  recognised_best_practice: 'bg-brown-dark text-white',
}

const pill = 'rounded-full px-2.5 py-1 font-semibold'

export function FamilyBadge({ family, small = false }: { family: Family; small?: boolean }) {
  const { t } = useTranslation()
  return (
    <span
      className={cx(pill, small ? 'text-xs' : 'text-[13px]', familyStyle[family] ?? 'bg-linen text-text')}
    >
      {t(`common.families_short.${family}`, { defaultValue: family })}
    </span>
  )
}

export function EvidenceBadge({ level, small = false }: { level: EvidenceLevel; small?: boolean }) {
  const { t } = useTranslation()
  return (
    <span
      className={cx(pill, small ? 'text-xs' : 'text-[13px]', evidenceStyle[level] ?? 'bg-linen text-text')}
    >
      {t(`common.evidence.${level}`, { defaultValue: level })}
    </span>
  )
}
