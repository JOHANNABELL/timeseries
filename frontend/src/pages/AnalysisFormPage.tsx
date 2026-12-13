// 4 · Formulaire d'analyse, construit à partir du catalogue envoyé par le serveur.
// Avec ?from=<id>, il est rempli avec le profil et les modèles de cette analyse (« Modifier le profil et relancer »).
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { errorCode } from '../api/httpClient'
import type { Catalog, Characteristic, Family, ModelSelection, Profile } from '../api/types'
import { PageLayout } from '../components/layout/PageLayout'
import { Button } from '../components/ui/Button'
import { Alert, LoadError, Spinner } from '../components/ui/Feedback'
import { RadioPills } from '../components/ui/Fields'
import { useData } from '../contexts/DataContext'
import { characteristicLabel, variantLabel } from '../lib/format'
import { useFormErrors } from '../lib/useFormErrors'

const FAMILIES: Family[] = ['statistical', 'machine_learning', 'deep_learning']

/** Valeurs de départ : « inconnu » quand le catalogue le propose, sinon la première variante. Tous les modèles cochés. */
function initialProfile(characteristics: Characteristic[]): Profile {
  return Object.fromEntries(
    characteristics.map((c) => [c.key, c.variants.includes('unknown') ? 'unknown' : (c.variants[0] ?? '')]),
  )
}

/** Garde seulement les valeurs encore présentes dans le catalogue (la version de la matrice a pu changer). */
function keepKnown(base: Profile, characteristics: Characteristic[], from?: Profile): Profile {
  if (!from) return base
  const result = { ...base }
  for (const c of characteristics)
    if (from[c.key] && c.variants.includes(from[c.key])) result[c.key] = from[c.key]
  return result
}

export default function AnalysisFormPage() {
  const { t } = useTranslation()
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
  // (les libellés viennent des fichiers de textes, les clés du catalogue restent les mêmes).
  const load = useCallback(
    () =>
      Promise.all([loadCatalog(), sourceId ? loadAnalysis(sourceId) : Promise.resolve(null)])
        .then(([cat, source]) => {
          setLoadError(null)
          setCatalog(cat)
          setData(
            keepKnown(
              initialProfile(cat.data_characteristics),
              cat.data_characteristics,
              source?.data_characteristics,
            ),
          )
          setTask(
            keepKnown(
              initialProfile(cat.task_characteristics),
              cat.task_characteristics,
              source?.task_characteristics,
            ),
          )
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

  // Libellés traduits par les fichiers de textes ; libellé du serveur si la clé est nouvelle.
  const rows = (characteristics: Characteristic[]) =>
    characteristics.map((c) => ({
      ...c,
      label: characteristicLabel(t, c.key, c.label),
      hint: t(`common.chars.${c.key}.hint`, { defaultValue: '' }),
    }))

  const notCovered = useMemo(() => {
    if (!catalog) return false
    return catalog.task_characteristics.some((c) => c.not_covered?.includes(task[c.key]))
  }, [catalog, task])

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
                {rows(catalog.data_characteristics).map((c) => (
                  <CharacteristicRow
                    key={c.key}
                    label={c.label}
                    hint={c.hint}
                    options={c.variants.map((v) => ({ value: v, label: variantLabel(t, v) }))}
                    value={data[c.key]}
                    onChange={(value) => setData((current) => ({ ...current, [c.key]: value }))}
                    error={errors.fields[c.key]}
                  />
                ))}
              </Section>

              <Section
                title={t('analysis.n_2_task_characteristics')}
                subtitle={t('analysis.what_you_ask_the')}
                delay="d2"
              >
                {rows(catalog.task_characteristics).map((c) => (
                  <CharacteristicRow
                    key={c.key}
                    label={c.label}
                    hint={c.hint}
                    options={c.variants.map((v) => ({ value: v, label: variantLabel(t, v) }))}
                    value={task[c.key]}
                    onChange={(value) => setTask((current) => ({ ...current, [c.key]: value }))}
                    error={errors.fields[c.key]}
                  />
                ))}
                {notCovered && (
                  <Alert tone="warning" className="mx-6 my-4">
                    {t('analysis.probabilistic_forecasting_is_not')}
                  </Alert>
                )}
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
                    {FAMILIES.map((family) => {
                      const list = catalog.models.filter((m) => m.family === family)
                      if (!list.length) return null
                      return (
                        <fieldset
                          key={family}
                          className="m-0 flex flex-col gap-2 rounded-[14px] border border-sand-light bg-cream p-4"
                        >
                          <legend className="px-1.5 text-sm font-semibold text-wine">
                            {t(`common.families.${family}`)}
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
                              {m.key}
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
                {rows([...catalog.data_characteristics, ...catalog.task_characteristics]).map((c) => (
                  <div
                    key={c.key}
                    className="flex justify-between gap-3 border-b border-dashed border-sand-light pb-2"
                  >
                    <dt className="text-text-muted">{c.label}</dt>
                    <dd className="m-0 text-right font-semibold">
                      {variantLabel(t, data[c.key] ?? task[c.key] ?? '')}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="m-0 text-sm text-text-soft">
                <strong>{selectedCount}</strong> {t('analysis.models_selected')}
              </p>
              {errors.general && <Alert tone="error">{errors.general}</Alert>}
              <Button
                size="lg"
                disabled={busy || selectedCount === 0 || notCovered}
                onClick={() => void onLaunch()}
                aria-describedby="cost-note"
              >
                {busy ? t('analysis.launching') : t('analysis.launch_the_matrix')}
              </Button>
              <p id="cost-note" className="m-0 text-[13px] leading-normal text-text-muted">
                {t('analysis.cost_is_not_part')}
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
