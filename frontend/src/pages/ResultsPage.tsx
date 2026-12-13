// 5 · Résultats et rapport : top 3, extensions, exclusions, note de famille, coût, points à savoir, rapport, avis.
// Tout ce qui est affiché vient de la réponse du serveur ; la page ne fait que la mettre en forme.
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { errorCode } from '../api/httpClient'
import type { Analysis, Catalog, Profile, Recommendation } from '../api/types'
import { PageLayout } from '../components/layout/PageLayout'
import { EvidenceBadge, FamilyBadge } from '../components/results/Badges'
import { FeedbackForm, ReportSectionForm } from '../components/results/ReportAndFeedback'
import { ButtonLink } from '../components/ui/Button'
import { Alert, LoadError, Note, Spinner } from '../components/ui/Feedback'
import { useData } from '../contexts/DataContext'
import {
  characteristicLabel,
  formatDate,
  formatList,
  formatScore,
  profileKeyLabel,
  variantLabel,
} from '../lib/format'

export default function ResultsPage() {
  const { t } = useTranslation()
  const { id = '' } = useParams()
  const { loadAnalysis, loadCatalog, analyses } = useData()
  const [error, setError] = useState<string | null>(null)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const analysis = analyses[id]

  const load = useCallback(() => {
    loadAnalysis(id)
      .then(() => setError(null))
      .catch((err: unknown) => setError(errorCode(err)))
    // Le catalogue donne seulement l'ordre d'affichage du profil ; sans lui, l'ordre reçu suffit.
    loadCatalog()
      .then(setCatalog)
      .catch(() => setCatalog(null))
  }, [id, loadAnalysis, loadCatalog])

  useEffect(load, [load])

  return (
    <PageLayout title={t('results.your_recommendation')}>
      <div className="mx-auto box-border flex w-full max-w-[1280px] flex-col gap-6 px-6 pt-10 pb-16">
        {error && (
          <>
            <Link to="/analyses" className="text-sm no-underline">
              {t('results.back_to_list')}
            </Link>
            <LoadError message={t(`errors.${error}`)} onRetry={load} />
          </>
        )}
        {!error && !analysis && <Spinner />}
        {analysis && <Results analysis={analysis} catalog={catalog} />}
      </div>
    </PageLayout>
  )
}

function Results({ analysis, catalog }: { analysis: Analysis; catalog: Catalog | null }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [first, ...others] = analysis.recommendations
  const shown = analysis.recommendations

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link to="/analyses" className="text-sm no-underline">
            {t('results.back_to_list')}
          </Link>
          <h1 className="m-0 font-brand text-[34px] font-bold">{t('results.your_recommendation')}</h1>
          <p className="m-0 text-sm text-text-muted">
            {t('results.analysis_id_matrix_version', {
              id: analysis.analysis_id.slice(0, 8),
              version: analysis.matrix_version.number,
              date: formatDate(analysis.created_at, lang),
            })}
          </p>
          <p className="m-0 text-[13px] text-text-muted">{t('results.relaunch_note')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink
            to={`/analysis/new?from=${analysis.analysis_id}`}
            variant="outline"
            className="min-h-12 rounded-xl text-base"
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#7A1F35"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            {t('results.edit_relaunch')}
          </ButtonLink>
          <a
            href="#report"
            className="bg-badge inline-flex min-h-12 items-center gap-2 rounded-xl px-5 font-semibold text-white no-underline hover:text-white"
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
            </svg>
            {t('results.report')}
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <aside
          aria-label={t('results.your_profile')}
          className="flex min-w-0 flex-[1_1_280px] flex-col gap-4"
        >
          <section className="card flex flex-col gap-3 rounded-[18px] px-[22px] py-5">
            <h2 className="m-0 font-brand text-lg font-semibold">{t('results.data_profile')}</h2>
            <ProfileList
              profile={analysis.data_characteristics}
              order={catalog?.data_characteristics.map((c) => c.key)}
            />
            <h2 className="mt-2 mb-0 font-brand text-lg font-semibold">{t('results.task')}</h2>
            <ProfileList
              profile={analysis.task_characteristics}
              order={catalog?.task_characteristics.map((c) => c.key)}
            />
          </section>
          {analysis.models && (
            <section className="card flex flex-col gap-3 rounded-[18px] px-[22px] py-5">
              <h2 className="m-0 font-brand text-lg font-semibold">{t('results.models_you_selected')}</h2>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0 text-[13px]">
                {Object.entries(analysis.models)
                  .filter(([, on]) => on)
                  .map(([model]) => (
                    <li key={model} className="rounded-full bg-linen px-2.5 py-1.5">
                      {model}
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </aside>

        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
          <Note>
            <strong>{t('results.how_to_read_a')}</strong> {t('results.the_score_ranks_a')}
          </Note>

          {analysis.warnings.length > 0 && (
            <Alert tone="warning">
              <strong>{t('results.warnings')}</strong>
              <ul className="m-0 mt-1 pl-5">
                {analysis.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Alert>
          )}

          <section aria-labelledby="top3" className="flex flex-col gap-3.5">
            <h2 id="top3" className="m-0 font-brand text-[22px] font-semibold">
              {t('results.top_3_models_to')}
            </h2>
            {first && <FirstCard rec={first} />}
            {others.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3.5">
                {others.map((rec) => (
                  <OtherCard key={rec.model} rec={rec} />
                ))}
              </div>
            )}
            <p className="m-0 text-sm text-text-soft">
              <strong>{t('results.extensions_to_test')}</strong>{' '}
              {analysis.extensions.length
                ? formatList(
                    analysis.extensions.map((e) =>
                      t('results.extension_item', { model: e.model, score: formatScore(e.score, lang) }),
                    ),
                    lang,
                  )
                : t('results.none_for_this_profile')}{' '}
              <strong>{t('results.excluded')}</strong>{' '}
              {analysis.excluded.length
                ? formatList(
                    analysis.excluded.map((e) =>
                      t('results.excluded_item', { model: e.model, reason: e.reason }),
                    ),
                    lang,
                  )
                : t('results.none_for_this_profile')}
            </p>
          </section>

          {analysis.family_notes.map((note) => (
            <section key={note.family} className="rise d3 card flex flex-col gap-2 rounded-[18px] px-6 py-5">
              <h2 className="m-0 font-brand text-lg font-semibold">
                {t('results.about_family', { family: t(`common.families.${note.family}`).toLowerCase() })}
              </h2>
              <p className="m-0 text-[15px] leading-relaxed text-text">{note.text}</p>
            </section>
          ))}

          {shown.length > 0 && (
            <section aria-labelledby="cost" className="card overflow-hidden rounded-[18px]">
              <div className="flex flex-col gap-1 px-6 pt-5 pb-2">
                <h2 id="cost" className="m-0 font-brand text-lg font-semibold">
                  {t('results.cost_evaluation')}
                </h2>
                <p className="m-0 text-[13px] text-text-muted">
                  {t('results.assessed_separately_cost_never')}
                </p>
              </div>
              <div className="overflow-x-auto" tabIndex={0}>
                <table className="ts-table">
                  <thead>
                    <tr>
                      <th scope="col">{t('results.model')}</th>
                      <th scope="col">{t('results.compute_cost')}</th>
                      <th scope="col">{t('results.parameters')}</th>
                      <th scope="col">{t('results.hardware')}</th>
                      <th scope="col">{t('results.implementation')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((rec) => (
                      <tr key={rec.model}>
                        <th scope="row" className="!bg-transparent font-semibold !text-ink">
                          {rec.model}
                        </th>
                        {(['compute', 'parameters', 'hardware', 'implementation'] as const).map((field) => (
                          <td key={field}>
                            {t(`results.levels.${rec.cost[field]}`, { defaultValue: rec.cost[field] })}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {shown.length > 0 && (
            <section aria-labelledby="know" className="flex flex-col gap-3">
              <h2 id="know" className="m-0 font-brand text-lg font-semibold">
                {t('results.points_to_know')}
              </h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3.5">
                {shown.map((rec) => (
                  <div
                    key={rec.model}
                    className="flex flex-col gap-2 rounded-2xl border border-sand-light bg-white px-5 py-[18px] text-sm leading-normal text-text"
                  >
                    <strong className="text-[15px] text-ink">{rec.model}</strong>
                    {rec.points_to_know.strengths.map((text) => (
                      <span key={text}>{t('results.strength', { text })}</span>
                    ))}
                    {rec.points_to_know.watch_out.map((text) => (
                      <span key={text}>{t('results.watch_out', { text })}</span>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )}

          <ReportSectionForm analysisId={analysis.analysis_id} />
          <FeedbackForm analysis={analysis} />
        </div>
      </div>
    </>
  )
}

function ProfileList({ profile, order }: { profile?: Profile; order?: string[] }) {
  const { t } = useTranslation()
  if (!profile) return null
  const keys = order?.filter((k) => k in profile) ?? Object.keys(profile)
  return (
    <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
      {keys.map((key) => (
        <div key={key} className="contents">
          <dt className="text-text-muted">{characteristicLabel(t, key)}</dt>
          <dd className="m-0 font-semibold">{variantLabel(t, profile[key])}</dd>
        </div>
      ))}
    </dl>
  )
}

function useInterpretation(rec: Recommendation, first: boolean): string {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { matched_variants, studies_count, outperformed } = rec.interpretation
  const variants = formatList(
    matched_variants.map((key) => profileKeyLabel(t, key)),
    lang,
  )
  const models = formatList(outperformed, lang)
  if (first) {
    return outperformed.length
      ? t('results.based_on_our_studies', { model: rec.model, variants, models, count: studies_count })
      : t('results.rank1_no_outperformed', { model: rec.model, variants, count: studies_count })
  }
  return outperformed.length
    ? t('results.s_score_it_outperformed_2', { models, count: studies_count })
    : t('results.ranked_well', { count: studies_count })
}

function FirstCard({ rec }: { rec: Recommendation }) {
  const { t, i18n } = useTranslation()
  const text = useInterpretation(rec, true)
  return (
    <article className="rise d1 flex flex-col gap-3.5 rounded-[18px] border-2 border-wine bg-white px-6 py-[22px]">
      <div className="flex flex-wrap items-center gap-3.5">
        <span
          aria-hidden="true"
          className="bg-badge flex size-10 items-center justify-center rounded-full font-brand font-bold text-white"
        >
          {rec.rank}
        </span>
        <h3 className="m-0 font-brand text-2xl font-bold">
          <span className="sr-only">{rec.rank}. </span>
          {rec.model}
        </h3>
        <FamilyBadge family={rec.family} />
        <EvidenceBadge level={rec.evidence.level} />
        <span className="ml-auto font-brand text-[22px] font-bold text-wine">
          {t('results.s_score', { score: formatScore(rec.score, i18n.language) })}
        </span>
      </div>
      <p className="m-0 text-[15px] leading-relaxed text-text">{text}</p>
    </article>
  )
}

function OtherCard({ rec }: { rec: Recommendation }) {
  const { t, i18n } = useTranslation()
  const text = useInterpretation(rec, false)
  return (
    <article className="lift rise d2 flex flex-col gap-3 rounded-[18px] border border-sand-light bg-white px-[22px] py-5">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-[34px] items-center justify-center rounded-full bg-linen font-bold text-brown"
        >
          {rec.rank}
        </span>
        <h3 className="m-0 font-brand text-xl font-bold">
          <span className="sr-only">{rec.rank}. </span>
          {rec.model}
        </h3>
        <FamilyBadge family={rec.family} small />
        <EvidenceBadge level={rec.evidence.level} small />
      </div>
      <p className="m-0 text-sm leading-normal text-text">
        {t('results.s_score', { score: formatScore(rec.score, i18n.language) })}. {text}
      </p>
    </article>
  )
}
