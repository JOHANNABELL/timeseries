// 5 · Résultats : top 3, famille recommandée, classements libre et restreint, exclusions, scénarios, rapport, avis.
// Tout ce qui est affiché vient de la réponse du serveur ; la page ne fait que la mettre en forme.
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { errorCode } from '../api/httpClient'
import type { Analysis, Catalog, Place, Profile } from '../api/types'
import { PageLayout } from '../components/layout/PageLayout'
import { FamilyBadge } from '../components/results/Badges'
import { FeedbackForm } from '../components/results/FeedbackForm'
import { ReportSection } from '../components/results/Report'
import { ButtonLink } from '../components/ui/Button'
import { Alert, LoadError, Note, Spinner } from '../components/ui/Feedback'
import { useData } from '../contexts/DataContext'
import { formatDate, formatScore } from '../lib/format'
import { pickLabel, useLabels } from '../lib/labels'
import { formatOr } from '../lib/useProfileText'

const TAILLE_TOP = 3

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
    // Le catalogue donne les libellés et l'ordre d'affichage ; sans lui, les codes de la matrice s'affichent.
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

function useScore() {
  const { i18n } = useTranslation()
  return (score: number | null) => (score === null ? '—' : formatScore(score, i18n.language))
}

function Results({ analysis, catalog }: { analysis: Analysis; catalog: Catalog | null }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const labels = useLabels()
  const result = analysis.result
  const top = result.classement.slice(0, TAILLE_TOP)
  const [first, ...others] = top
  const noCapital = result.classement.length > 0 && result.classement.every((p) => p.s_cap === null)
  const selected = Object.entries(analysis.models)
    .filter(([, on]) => on)
    .map(([model]) => model)

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link to="/analyses" className="text-sm no-underline print:hidden">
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
          <p className="m-0 text-[13px] text-text-muted print:hidden">{t('results.relaunch_note')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 print:hidden">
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
            <p className="m-0 text-[13px] text-text-muted">
              {t('results.basis', {
                used: result.groupes_utilises.length,
                missing: result.groupes_manquants.length,
              })}
            </p>
          </section>
          <section className="card flex flex-col gap-3 rounded-[18px] px-[22px] py-5">
            <h2 className="m-0 font-brand text-lg font-semibold">{t('results.models_you_selected')}</h2>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0 text-[13px]">
              {selected.map((model) => (
                <li key={model} className="rounded-full bg-linen px-2.5 py-1.5">
                  {labels.model(model)}
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
          <Note>
            <strong>{t('results.how_to_read_a')}</strong> {t('results.how_to_read_scores')}
          </Note>

          {result.avertissements.length > 0 && (
            <Alert tone="warning">
              <strong>{t('results.warnings')}</strong>
              <ul className="m-0 mt-1 pl-5">
                {result.avertissements.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Alert>
          )}
          {noCapital && <Alert tone="warning">{t('results.no_capital_known')}</Alert>}

          <section aria-labelledby="top3" className="flex flex-col gap-3.5">
            <h2 id="top3" className="m-0 font-brand text-[22px] font-semibold">
              {t('results.top_3_models_to')}
            </h2>
            {first ? <FirstCard place={first} /> : <p className="m-0">{t('results.no_model_ranked')}</p>}
            {others.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3.5">
                {others.map((place) => (
                  <OtherCard key={place.modeles.join('|')} place={place} />
                ))}
              </div>
            )}
            {result.famille_recommandee && (
              <p className="m-0 text-[15px]">
                <strong>{t('results.recommended_family')}</strong> {labels.family(result.famille_recommandee)}
              </p>
            )}
          </section>

          <RankingTable
            id="ranking"
            title={t('results.full_ranking')}
            subtitle={t('results.full_ranking_note')}
            places={result.classement}
          />
          <RankingTable
            id="restricted"
            title={t('results.your_models_ranking')}
            subtitle={t('results.your_models_ranking_note')}
            places={result.classement_restreint}
          />

          <section aria-labelledby="excluded" className="card flex flex-col gap-3 rounded-[18px] px-6 py-5">
            <h2 id="excluded" className="m-0 font-brand text-lg font-semibold">
              {t('results.exclusions_and_penalties')}
            </h2>
            {result.exclus.length === 0 ? (
              <p className="m-0 text-sm text-text-soft">{t('results.none_for_this_profile')}</p>
            ) : (
              <ul className="m-0 flex flex-col gap-2 pl-5 text-sm leading-normal">
                {result.exclus.map((e) => (
                  <li key={`${e.modele}-${e.variante}`}>
                    <strong>{labels.model(e.modele)}</strong> ·{' '}
                    {e.type === 'exclusion' ? t('results.excluded_for') : t('results.penalised_for')}{' '}
                    {labels.variant(e.variante)}
                    {pickLabel({ fr: e.raison_fr, en: e.raison_en }, lang, '') &&
                      ` — ${pickLabel({ fr: e.raison_fr, en: e.raison_en }, lang, '')}`}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {result.scenarios.length > 0 && (
            <section
              aria-labelledby="scenarios"
              className="card flex flex-col gap-3 rounded-[18px] px-6 py-5"
            >
              <h2 id="scenarios" className="m-0 font-brand text-lg font-semibold">
                {t('results.scenarios')}
              </h2>
              <p className="m-0 text-[13px] text-text-muted">{t('results.scenarios_note')}</p>
              {result.scenarios.map((scenario) => (
                <div key={scenario.groupe} className="flex flex-col gap-1">
                  <h3 className="m-0 text-[15px] font-semibold">{labels.group(scenario.groupe)}</h3>
                  <ul className="m-0 flex flex-col gap-1 pl-5 text-sm">
                    {Object.entries(scenario.si).map(([variant, places]) => (
                      <li key={variant}>
                        {t('results.scenario_line', {
                          variant: labels.variantShort(variant),
                          models: places[0]
                            ? formatOr(places[0].map(labels.model), lang)
                            : t('results.no_model_ranked'),
                        })}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}

          <ReportSection />
          <FeedbackForm analysis={analysis} />
        </div>
      </div>
    </>
  )
}

function useModels(place: Place): string {
  const { i18n } = useTranslation()
  const labels = useLabels()
  return formatOr(place.modeles.map(labels.model), i18n.language)
}

function ProfileList({ profile, order }: { profile: Profile; order?: string[] }) {
  const { t } = useTranslation()
  const labels = useLabels()
  const keys = order ?? Object.keys(profile)
  if (keys.length === 0) return null
  return (
    <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
      {keys.map((key) => (
        <div key={key} className="contents">
          <dt className="text-text-muted">{labels.group(key)}</dt>
          <dd className="m-0 font-semibold">
            {profile[key] ? labels.variantShort(profile[key]) : t('common.variants.unknown')}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Scores({ place }: { place: Place }) {
  const { t } = useTranslation()
  const score = useScore()
  return (
    <span>
      {t('results.s_cap_value', { score: score(place.s_cap) })} ·{' '}
      {t('results.s_int_value', { score: score(place.s_int) })}
    </span>
  )
}

function FirstCard({ place }: { place: Place }) {
  const models = useModels(place)
  return (
    <article className="rise d1 flex flex-col gap-3.5 rounded-[18px] border-2 border-wine bg-white px-6 py-[22px]">
      <div className="flex flex-wrap items-center gap-3.5">
        <span
          aria-hidden="true"
          className="bg-badge flex size-10 items-center justify-center rounded-full font-brand font-bold text-white"
        >
          {place.rang}
        </span>
        <h3 className="m-0 font-brand text-2xl font-bold">
          <span className="sr-only">{place.rang}. </span>
          {models}
        </h3>
        <FamilyBadge family={place.famille} />
        <span className="ml-auto font-brand text-lg font-bold text-wine">
          <Scores place={place} />
        </span>
      </div>
    </article>
  )
}

function OtherCard({ place }: { place: Place }) {
  const models = useModels(place)
  return (
    <article className="lift rise d2 flex flex-col gap-3 rounded-[18px] border border-sand-light bg-white px-[22px] py-5">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-[34px] items-center justify-center rounded-full bg-linen font-bold text-brown"
        >
          {place.rang}
        </span>
        <h3 className="m-0 font-brand text-xl font-bold">
          <span className="sr-only">{place.rang}. </span>
          {models}
        </h3>
        <FamilyBadge family={place.famille} small />
      </div>
      <p className="m-0 text-sm leading-normal text-text">
        <Scores place={place} />
      </p>
    </article>
  )
}

function RankingTable({
  id,
  title,
  subtitle,
  places,
}: {
  id: string
  title: string
  subtitle: string
  places: Place[]
}) {
  const { t, i18n } = useTranslation()
  const labels = useLabels()
  const score = useScore()
  if (places.length === 0) return null
  return (
    <section aria-labelledby={id} className="card overflow-hidden rounded-[18px]">
      <div className="flex flex-col gap-1 px-6 pt-5 pb-2">
        <h2 id={id} className="m-0 font-brand text-lg font-semibold">
          {title}
        </h2>
        <p className="m-0 text-[13px] text-text-muted">{subtitle}</p>
      </div>
      <div className="overflow-x-auto" tabIndex={0}>
        <table className="ts-table">
          <thead>
            <tr>
              <th scope="col">{t('results.rank')}</th>
              <th scope="col">{t('results.model')}</th>
              <th scope="col">{t('results.family')}</th>
              <th scope="col">S_cap</th>
              <th scope="col">S_int</th>
            </tr>
          </thead>
          <tbody>
            {places.map((place) => (
              <tr key={place.modeles.join('|')}>
                <td>{place.exclu ? '—' : place.rang}</td>
                <th scope="row" className="!bg-transparent font-semibold !text-ink">
                  {formatOr(place.modeles.map(labels.model), i18n.language)}
                </th>
                <td>{labels.family(place.famille)}</td>
                {place.exclu ? (
                  <td colSpan={2}>{t('results.excluded_by_rule')}</td>
                ) : (
                  <>
                    <td>{score(place.s_cap)}</td>
                    <td>{score(place.s_int)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
