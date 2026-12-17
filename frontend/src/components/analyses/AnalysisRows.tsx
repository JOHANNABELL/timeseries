// Affichage d'une analyse passée : pastille d'avis, ligne du tableau, carte de l'accueil.
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { AnalysisSummary } from '../../api/types'
import { cx } from '../../lib/cx'
import { formatDate } from '../../lib/format'
import { useFirstPlace, useProfileText } from '../../lib/useProfileText'

export function FeedbackChip({ feedback }: { feedback: AnalysisSummary['feedback'] }) {
  const { t } = useTranslation()
  const kind = feedback?.useful === true ? 'useful' : feedback?.useful === false ? 'not_useful' : 'none'
  const styles = {
    useful: 'bg-success-soft text-success',
    not_useful: 'bg-wine-soft text-wine-dark',
    none: 'bg-linen text-text-soft',
  }
  const labels = {
    useful: t('analyses.useful'),
    not_useful: t('analyses.not_useful'),
    none: t('analyses.no_feedback'),
  }
  return (
    <span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', styles[kind])}>{labels[kind]}</span>
  )
}

/** Carte compacte de l'accueil connecté (« Mes dernières analyses »). */
export function RecentAnalysisCard({ item }: { item: AnalysisSummary }) {
  const { t, i18n } = useTranslation()
  const profile = useProfileText()
  const firstPlace = useFirstPlace()
  return (
    <Link
      to={`/analysis/${item.analysis_id}`}
      className="lift flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[14px] border border-sand-light bg-cream px-[18px] py-3.5 text-ink no-underline hover:text-ink"
    >
      <span className="flex flex-col gap-0.5">
        <strong className="text-[15px]">{firstPlace(item.first_place)}</strong>
        <span className="text-[13px] text-text-muted">{profile(item.profile_summary)}</span>
      </span>
      <span className="text-[13px] text-text-muted">
        {formatDate(item.created_at, i18n.language)} ·{' '}
        {t('analyses.version_short', { version: item.matrix_version.number })}
      </span>
    </Link>
  )
}
