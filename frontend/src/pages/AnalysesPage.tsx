// 3b · Mes analyses : tableau paginé, de la plus récente à la plus ancienne.
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorCode } from '../api/httpClient'
import type { AnalysisSummary } from '../api/types'
import { FeedbackChip } from '../components/analyses/AnalysisRows'
import { useFirstPlace, useProfileText } from '../lib/useProfileText'
import { PageLayout } from '../components/layout/PageLayout'
import { Button, ButtonLink } from '../components/ui/Button'
import { LoadError, Spinner } from '../components/ui/Feedback'
import { useData } from '../contexts/DataContext'
import { formatDate } from '../lib/format'

const PAGE_SIZE = 20

export default function AnalysesPage() {
  const { t, i18n } = useTranslation()
  const { listAnalyses } = useData()
  const profile = useProfileText()
  const firstPlace = useFirstPlace()
  const [items, setItems] = useState<AnalysisSummary[]>([])
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Les états ne changent qu'à l'arrivée de la réponse.
  const fetchPage = useCallback(
    (next: number) =>
      listAnalyses(next, PAGE_SIZE)
        .then((result) => {
          setItems((current) => (next === 1 ? result.items : [...current, ...result.items]))
          setTotal(result.total)
          setPage(next)
          setError(null)
        })
        .catch((err: unknown) => setError(errorCode(err)))
        .finally(() => setBusy(false)),
    [listAnalyses],
  )

  useEffect(() => {
    void fetchPage(1)
  }, [fetchPage])

  const loadPage = (next: number) => {
    setBusy(true)
    void fetchPage(next)
  }

  return (
    <PageLayout title={t('analyses.title')}>
      <div className="mx-auto box-border flex w-full max-w-[1160px] flex-col gap-6 px-6 pt-12 pb-16">
        <div className="rise flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 font-brand text-4xl font-bold">{t('analyses.title')}</h1>
            <p className="m-0 text-base text-text-soft">{t('analyses.intro')}</p>
          </div>
          <ButtonLink to="/analysis/new" className="min-h-12 px-5 text-base">
            {t('analyses.new')}
          </ButtonLink>
        </div>

        {total === null && !error && <Spinner />}
        {error && <LoadError message={t(`errors.${error}`)} onRetry={() => loadPage(page + 1)} />}
        {total === 0 && <p className="m-0 text-base text-text-soft">{t('analyses.empty')}</p>}

        {items.length > 0 && (
          <section className="rise d1 card overflow-hidden">
            <div className="overflow-x-auto" tabIndex={0}>
              <table className="ts-table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">{t('analyses.col_date')}</th>
                    <th scope="col">{t('analyses.col_top')}</th>
                    <th scope="col">{t('analyses.col_profile')}</th>
                    <th scope="col">{t('analyses.col_version')}</th>
                    <th scope="col">{t('analyses.col_feedback')}</th>
                    <th scope="col">
                      <span className="sr-only">{t('analyses.open')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.analysis_id} className="transition-colors hover:bg-cream">
                      <td className="text-text-muted">{formatDate(item.created_at, i18n.language)}</td>
                      <td className="font-semibold">
                        {firstPlace(item.first_place)}
                        {item.source_analysis_id && (
                          <span className="block text-xs font-normal text-text-muted">
                            {t('analyses.relaunched_from', { id: item.source_analysis_id.slice(0, 8) })}
                          </span>
                        )}
                      </td>
                      <td>{profile(item.profile_summary)}</td>
                      <td className="text-text-muted">
                        {t('analyses.version_short', { version: item.matrix_version.number })}
                      </td>
                      <td>
                        <FeedbackChip feedback={item.feedback} />
                      </td>
                      <td className="text-right">
                        <ButtonLink
                          to={`/analysis/${item.analysis_id}`}
                          variant="outline"
                          aria-label={`${t('analyses.open')} · ${firstPlace(item.first_place)} · ${formatDate(item.created_at, i18n.language)}`}
                          className="min-h-10 px-3.5"
                        >
                          {t('analyses.open')}
                        </ButtonLink>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {items.length > 0 && (
          <p className="rise d2 m-0 text-sm text-text-muted">{t('analyses.version_note')}</p>
        )}

        {total !== null && items.length < total && (
          <div className="flex flex-col items-center gap-2">
            <Button variant="quiet" disabled={busy} onClick={() => loadPage(page + 1)}>
              {t('analyses.show_more')}
            </Button>
            <span className="text-xs text-text-muted">
              {t('analyses.page_of', { shown: items.length, total })}
            </span>
          </div>
        )}
      </div>
    </PageLayout>
  )
}
