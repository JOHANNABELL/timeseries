// 4 · Formulaire d'analyse, construit à partir du catalogue envoyé par le serveur (codes et libellés de la matrice).
// Avec ?from=<id>, il est rempli avec le profil et les modèles de cette analyse (« Modifier le profil et relancer »).
// Une caractéristique laissée sur « Inconnu » n'est pas envoyée : le serveur la retire du calcul et propose des scénarios.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { errorCode } from '../api/httpClient'
import type { Catalog, Characteristic, ModelSelection, Profile } from '../api/types'
import { PageLayout } from '../components/layout/PageLayout'
import { Button } from '../components/ui/Button'
import { Alert, LoadError, Spinner } from '../components/ui/Feedback'
import { RadioPills } from '../components/ui/Fields'
import { useData } from '../contexts/DataContext'
import { catalogLabels } from '../lib/labels'
import { useFormErrors } from '../lib/useFormErrors'

/** Valeur des boutons pour « Inconnu » : la clé est alors retirée du profil envoyé. */
const UNKNOWN = ''

/** Garde seulement les valeurs encore présentes dans le catalogue (la version de la matrice a pu changer). */
function keepKnown(characteristics: Characteristic[], from?: Profile): Profile {
  const result: Profile = {}
  for (const c of characteristics) {
    const value = from?.[c.key]
    if (value && c.variants.some((v) => v.code === value)) result[c.key] = value
  }
  return result
}

function withValue(profile: Profile, key: string, value: string): Profile {
  const next = { ...profile }
  if (value === UNKNOWN) delete next[key]
  else next[key] = value
  return next
}

export default function AnalysisFormPage() {
  const { t, i18n } = useTranslation()
  const { loadCatalog, loadAnalysis, launchMatrix } = useData()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const sourceId = params.get('from')

  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [data, setData] = useState<Profile>({})
  const [task, setTask] = useState<Profile>({})
  const [models, setModels] = useState<ModelSelection>({})
  const [busy, setBusy] = useState(false)
  const { errors, fromError, clear } = useFormErrors()

  // Chargement unique par analyse source : changer de langue ne remet pas le formulaire à zéro
  // (le catalogue porte les libellés des deux langues).
  const load = useCallback(
    () =>
      Promise.all([loadCatalog(), sourceId ? loadAnalysis(sourceId) : Promise.resolve(null)])
        .then(([cat, source]) => {
          setLoadError(null)
          setCatalog(cat)
          setData(keepKnown(cat.data_characteristics, source?.data_characteristics))
          setTask(keepKnown(cat.task_characteristics, source?.task_characteristics))
          setModels(
            Object.fromEntries(
              cat.models.map((m) => [m.key, source?.models ? Boolean(source.models[m.key]) : true]),
            ),
          )
        })
        .catch((error: unknown) => setLoadError(errorCode(error))),
    [loadCatalog, loadAnalysis, sourceId],
  )

  useEffect(() => {
    void load()
  }, [load])

  const labels = catalogLabels(catalog, i18n.language)
  // Pour une ligne : « Inconnu » puis les variantes du groupe ; l'aide affichée est celle de la variante choisie.
  const options = (c: Characteristic) => [
    { value: UNKNOWN, label: t('common.variants.unknown') },
    ...c.variants.map((v) => ({ value: v.code, label: labels.variantShort(v.code) })),
  ]
  const fieldError = (side: 'data_characteristics' | 'task_characteristics', key: string) =>
    errors.fields[`${side}.${key}`]

  const selectedCount = Object.values(models).filter(Boolean).length
  const allChecked = selectedCount === Object.keys(models).length

  const onLaunch = async () => {
    setBusy(true)
    clear()
    try {
      const analysis = await launchMatrix({
        data_characteristics: data,
        task_characteristics: task,
        models,
        ...(sourceId ? { source_analysis_id: sourceId } : {}),
      })
      navigate(`/analysis/${analysis.analysis_id}`)
    } catch (error) {
      fromError(error)
      setBusy(false)
    }
  }

  return (
    <PageLayout title={t('common.nav.choose_model')}>
      <div className="mx-auto box-border flex w-full max-w-[1240px] flex-col gap-6 px-6 pt-10 pb-16">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 font-brand text-[34px] font-bold">{t('analysis.choose_your_data_and')}</h1>
          <p className="m-0 text-base text-text-soft">{t('analysis.for_each_characteristic_on')}</p>
        </div>

        {sourceId && catalog && (
          <Alert tone="success">{t('analysis.prefilled_note', { id: sourceId.slice(0, 8) })}</Alert>
        )}
        {loadError && <LoadError message={t(`errors.${loadError}`)} onRetry={() => void load()} />}
        {!catalog && !loadError && <Spinner />}

        {catalog && (
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
              <Section
                title={t('analysis.n_1_data_characteristics')}
                subtitle={t('analysis.what_your_series_looks')}
                delay="d1"
              >
                {catalog.data_characteristics.map((c) => (
                  <CharacteristicRow
                    key={c.key}
                    label={labels.group(c.key)}
                    hint={data[c.key] ? labels.help(data[c.key]) : ''}
                    options={options(c)}
                    value={data[c.key] ?? UNKNOWN}
                    onChange={(value) => setData((current) => withValue(current, c.key, value))}
                    error={fieldError('data_characteristics', c.key)}
                  />
                ))}
              </Section>

              <Section
                title={t('analysis.n_2_task_characteristics')}
                subtitle={t('analysis.what_you_ask_the')}
                delay="d2"
              >
                {catalog.task_characteristics.map((c) => (
                  <CharacteristicRow
                    key={c.key}
                    label={labels.group(c.key)}
                    hint={
                      c.role === 'filtre'
                        ? t('analysis.filter_not_in_score')
                        : task[c.key]
                          ? labels.help(task[c.key])
                          : ''
                    }
                    options={options(c)}
                    value={task[c.key] ?? UNKNOWN}
                    onChange={(value) => setTask((current) => withValue(current, c.key, value))}
                    error={fieldError('task_characteristics', c.key)}
                  />
                ))}
              </Section>

              <Section
                title={t('analysis.n_3_choose_your_models')}
                subtitle={t('analysis.the_top_3_is')}
                delay="d3"
              >
                <div className="flex flex-col gap-4 px-6 py-5">
                  <label className="flex min-h-11 items-center gap-2.5 text-[15px] font-semibold">
                    <input
                      type="checkbox"
                      className="size-5 accent-wine"
                      checked={allChecked}
                      onChange={() =>
                        setModels((current) =>
                          Object.fromEntries(Object.keys(current).map((k) => [k, !allChecked])),
                        )
                      }
                    />
                    {t('analysis.select_all_models')}
                  </label>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
                    {catalog.families.map((family) => {
                      const list = catalog.models.filter((m) => m.family === family.key)
                      if (!list.length) return null
                      return (
                        <fieldset
                          key={family.key}
                          className="m-0 flex flex-col gap-2 rounded-[14px] border border-sand-light bg-cream p-4"
                        >
                          <legend className="px-1.5 text-sm font-semibold text-wine">
                            {labels.family(family.key)}
                          </legend>
                          {list.map((m) => (
                            <label key={m.key} className="flex min-h-10 items-center gap-2.5 text-[15px]">
                              <input
                                type="checkbox"
                                className="size-5 accent-wine"
                                checked={Boolean(models[m.key])}
                                onChange={() =>
                                  setModels((current) => ({ ...current, [m.key]: !current[m.key] }))
                                }
                              />
                              {labels.model(m.key)}
                            </label>
                          ))}
                        </fieldset>
                      )
                    })}
                  </div>
                  {(selectedCount === 0 || errors.fields.models) && (
                    <p className="m-0 text-sm text-wine" role="alert">
                      {t('errors.no_model_selected')}
                    </p>
                  )}
                </div>
              </Section>
            </div>

            <aside
              aria-label={t('analysis.summary')}
              className="rise d2 card flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[18px] p-6 min-[1100px]:sticky min-[1100px]:top-6"
            >
              <h2 className="m-0 font-brand text-xl font-semibold">{t('analysis.your_profile')}</h2>
              <dl className="m-0 flex flex-col gap-2.5 text-sm">
                {[...catalog.data_characteristics, ...catalog.task_characteristics].map((c) => {
                  const value = data[c.key] ?? task[c.key]
                  return (
                    <div
                      key={c.key}
                      className="flex justify-between gap-3 border-b border-dashed border-sand-light pb-2"
                    >
                      <dt className="text-text-muted">{labels.group(c.key)}</dt>
                      <dd className="m-0 text-right font-semibold">
                        {value ? labels.variantShort(value) : t('common.variants.unknown')}
                      </dd>
                    </div>
                  )
                })}
              </dl>
              <p className="m-0 text-sm text-text-soft">
                <strong>{selectedCount}</strong> {t('analysis.models_selected')}
              </p>
              {errors.general && <Alert tone="error">{errors.general}</Alert>}
              <Button
                size="lg"
                disabled={busy || selectedCount === 0}
                onClick={() => void onLaunch()}
                aria-describedby="cost-note"
              >
                {busy ? t('analysis.launching') : t('analysis.launch_the_matrix')}
              </Button>
              <p id="cost-note" className="m-0 text-[13px] leading-normal text-text-muted">
                {t('analysis.unknown_note')} {t('analysis.cost_is_not_part')}
              </p>
            </aside>
          </div>
        )}
      </div>
    </PageLayout>
  )
}

function Section({
  title,
  subtitle,
  delay,
  children,
}: {
  title: string
  subtitle: string
  delay: string
  children: ReactNode
}) {
  return (
    <details
      open
      className={`rise ${delay} overflow-hidden rounded-[18px] border border-sand-light bg-white`}
    >
      <summary className="flex items-center justify-between border-b border-sand-light px-6 py-5">
        <span className="flex flex-col gap-0.5">
          <span className="font-brand text-xl font-semibold">{title}</span>
          <span className="text-sm text-text-muted">{subtitle}</span>
        </span>
        <svg
          className="chev"
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#7A1F35"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="flex flex-col">{children}</div>
    </details>
  )
}

function CharacteristicRow({
  label,
  hint,
  options,
  value,
  onChange,
  error,
}: {
  label: string
  hint: string
  options: Array<{ value: string; label: string }>
  value: string | undefined
  onChange: (value: string) => void
  error?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-linen px-6 py-4">
      <div className="flex flex-[1_1_220px] flex-col gap-0.5">
        <span className="text-[15px] font-semibold">{label}</span>
        {hint && <span className="text-[13px] text-text-muted">{hint}</span>}
        {error && <span className="text-[13px] text-wine">{error}</span>}
      </div>
      <RadioPills label={label} options={options} value={value ?? ''} onChange={onChange} />
    </div>
  )
}
