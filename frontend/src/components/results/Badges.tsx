// Pastille de famille, aux couleurs des maquettes. La famille est le code de la matrice (Statistique, ML, DL…).
import { cx } from '../../lib/cx'
import { useLabels } from '../../lib/labels'

const familyStyle: Record<string, string> = {
  Statistique: 'bg-stat-soft text-stat',
  ML: 'bg-warning-soft text-warning-text',
  DL: 'bg-wine-soft text-wine-dark',
}

const pill = 'rounded-full px-2.5 py-1 font-semibold'

export function FamilyBadge({ family, small = false }: { family: string; small?: boolean }) {
  const labels = useLabels()
  return (
    <span
      className={cx(pill, small ? 'text-xs' : 'text-[13px]', familyStyle[family] ?? 'bg-linen text-text')}
    >
      {labels.family(family)}
    </span>
  )
}
