// 3 · Accueil connecté : trois accès, l'encadré « Avant de commencer » et les trois dernières analyses.
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorCode } from '../api/httpClient'
import type { AnalysisSummary } from '../api/types'
import { RecentAnalysisCard } from '../components/analyses/AnalysisRows'
import { PageLayout } from '../components/layout/PageLayout'
import { ButtonLink } from '../components/ui/Button'
import { InfoIcon, LoadError, Spinner } from '../components/ui/Feedback'
import { useData } from '../contexts/DataContext'

const icons = {
  choose: (
    <svg
      aria-hidden="true"
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 17l5-5 4 4 8-8" />
      <path d="M14 8h6v6" />
    </svg>
  ),
  matrix: (
    <svg
      aria-hidden="true"
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#7A1F35"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  docs: (
    <svg
      aria-hidden="true"
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#7A1F35"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" />
      <path d="M4 17a3 3 0 0 1 3-3h11" />
    </svg>
  ),
}

export default function DashboardPage() {
  const { t } = useTranslation()
  const { listAnalyses } = useData()
  const [recent, setRecent] = useState<AnalysisSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Les états ne changent qu'à l'arrivée de la réponse (pas d'écriture synchrone dans l'effet).
  const load = useCallback(
    () =>
      listAnalyses(1, 3)
        .then((page) => {
          setRecent(page.items)
          setError(null)
        })
        .catch((err: unknown) => setError(errorCode(err))),
    [listAnalyses],
  )

  useEffect(() => {
    void load()
  }, [load])

  const cards = [
    {
      to: '/analysis/new',
      title: t('common.nav.choose_model'),
      text: t('dashboard.describe_your_series_and'),
      cta: t('dashboard.start_an_analysis'),
      icon: icons.choose,
      dark: true,
      delay: 'd1',
    },
    {
      to: '/matrix',
      title: t('common.nav.matrix'),
      text: t('dashboard.follow_each_step_from'),
      cta: t('dashboard.see_the_method'),
      icon: icons.matrix,
      dark: false,
      delay: 'd2',
    },
    {
      to: '/docs',
      title: t('common.nav.docs'),
      text: t('dashboard.learn_what_each_characteristic'),
      cta: t('dashboard.read_the_docs'),
      icon: icons.docs,
      dark: false,
      delay: 'd3',
    },
  ]

  return (
    <PageLayout title={t('dashboard.welcome_back')}>
      <div className="mx-auto box-border flex w-full max-w-[1160px] flex-col gap-8 px-6 pt-12 pb-16">
        <div className="flex flex-col gap-2">
          <h1 className="rise m-0 font-brand text-4xl font-bold tracking-[-0.5px]">
            {t('dashboard.welcome_back')}
          </h1>
          <p className="m-0 text-[17px] text-text-soft">{t('dashboard.what_would_you_like')}</p>
        </div>

        <section
          aria-label={t('dashboard.before_you_start_2')}
          className="rise d1 flex flex-wrap items-center gap-5 rounded-2xl border border-note-border bg-note px-6 py-5"
        >
          <InfoIcon size={28} />
          <p className="m-0 flex-[1_1_420px] text-[15px] leading-normal text-text">
            <strong>{t('dashboard.before_you_start')}</strong> {t('dashboard.a_score_ranks_models')}
          </p>
          <ButtonLink to="/docs/read_score" variant="outline">
            {t('dashboard.take_the_tour')}
          </ButtonLink>
        </section>

        <section className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
          {cards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className={
                `lift rise ${card.delay} box-border flex min-h-[280px] flex-col gap-4 rounded-[20px] p-8 no-underline ` +
                (card.dark
                  ? 'bg-deep text-white hover:text-white'
                  : 'border border-sand-light bg-white text-ink hover:text-ink')
              }
            >
              {card.icon}
              <h2 className="m-0 font-brand text-[26px] font-semibold">{card.title}</h2>
              <p className={`m-0 text-base leading-normal ${card.dark ? 'text-blush' : 'text-text-soft'}`}>
                {card.text}
              </p>
              <span className={`mt-auto font-semibold ${card.dark ? 'text-white' : 'text-wine'}`}>
                {card.cta}
              </span>
            </Link>
          ))}
        </section>

        <section aria-labelledby="recent" className="rise d3 card flex flex-col gap-4 px-7 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="recent" className="m-0 font-brand text-[22px] font-semibold">
                {t('dashboard.recent_title')}
              </h2>
              <p className="m-0 text-sm text-text-soft">{t('dashboard.recent_text')}</p>
            </div>
            <ButtonLink to="/analyses" variant="outline">
              {t('dashboard.recent_cta')}
            </ButtonLink>
          </div>
          {error && <LoadError message={t(`errors.${error}`)} onRetry={() => void load()} />}
          {!error && recent === null && <Spinner />}
          {recent?.length === 0 && <p className="m-0 text-[15px] text-text-soft">{t('analyses.empty')}</p>}
          {recent && recent.length > 0 && (
            <div className="flex flex-col gap-2.5">
              {recent.map((item) => (
                <RecentAnalysisCard key={item.analysis_id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </PageLayout>
  )
}
