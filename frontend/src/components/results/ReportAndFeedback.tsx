// Bas de la page de résultats : téléchargement du rapport PDF et avis de l'utilisateur.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorCode } from '../../api/httpClient'
import type { Analysis, ReportSection } from '../../api/types'
import { useData } from '../../contexts/DataContext'
import { cx } from '../../lib/cx'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Feedback'

const SECTIONS: Array<{ key: ReportSection; label: string; checked: boolean }> = [
  { key: 'profile', label: 'results.profile', checked: true },
  { key: 'top3', label: 'results.top_3_and_scores', checked: true },
  { key: 'interpretation', label: 'results.interpretation', checked: true },
  { key: 'cost', label: 'results.cost_evaluation', checked: true },
  { key: 'points_to_know', label: 'results.points_to_know', checked: false },
  { key: 'extensions', label: 'results.extensions', checked: false },
]

export function ReportSectionForm({ analysisId }: { analysisId: string }) {
  const { t } = useTranslation()
  const { downloadReport } = useData()
  const [chosen, setChosen] = useState<Set<ReportSection>>(
    new Set(SECTIONS.filter((s) => s.checked).map((s) => s.key)),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = (key: ReportSection) =>
    setChosen((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const onDownload = async () => {
    setBusy(true)
    setError(null)
    try {
      // Ordre des rubriques du contrat d'API, quel que soit l'ordre des clics.
      await downloadReport(
        analysisId,
        SECTIONS.map((s) => s.key).filter((key) => chosen.has(key)),
      )
    } catch (err) {
      setError(t(`errors.${errorCode(err)}`))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      id="report"
      aria-labelledby="rep"
      className="card flex scroll-mt-6 flex-col gap-4 rounded-[18px] px-6 py-[22px]"
    >
      <h2 id="rep" className="m-0 font-brand text-xl font-semibold">
        {t('results.download_your_report')}
      </h2>
      <p className="m-0 text-sm text-text-muted">{t('results.one_page_in_pdf')}</p>
      <fieldset className="m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-4 gap-y-1 border-0 p-0 text-[15px]">
        <legend className="sr-only">{t('results.one_page_in_pdf')}</legend>
        {SECTIONS.map((section) => (
          <label key={section.key} className="flex min-h-10 items-center gap-2.5">
            <input
              type="checkbox"
              className="size-5 accent-wine"
              checked={chosen.has(section.key)}
              onChange={() => toggle(section.key)}
            />
            {t(section.label)}
          </label>
        ))}
      </fieldset>
      {chosen.size === 0 && <p className="m-0 text-sm text-wine">{t('results.select_one_section')}</p>}
      {error && <Alert tone="error">{error}</Alert>}
      <Button
        className="min-h-12 self-start px-[22px] text-[15px]"
        disabled={busy || chosen.size === 0}
        onClick={() => void onDownload()}
      >
        {busy ? t('results.downloading') : t('results.download_pdf')}
      </Button>
    </section>
  )
}

const NOT_DECIDED = ''
const OTHER = 'other'

export function FeedbackForm({ analysis }: { analysis: Analysis }) {
  const { t } = useTranslation()
  const { sendFeedback } = useData()
  const initial = analysis.feedback
  const [useful, setUseful] = useState<boolean | null>(initial?.useful ?? null)
  const [chosen, setChosen] = useState<string>(initial?.chosen_model ?? NOT_DECIDED)
  const [other, setOther] = useState(initial?.chosen_model_other ?? '')
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)

  // Choix proposés : le top 3 et les autres modèles retenus par l'utilisateur, sans doublon.
  const options = [
    ...new Set([
      ...analysis.recommendations.map((r) => r.model),
      ...Object.entries(analysis.models ?? {})
        .filter(([, on]) => on)
        .map(([key]) => key),
    ]),
  ]

  const onSend = async () => {
    setState('busy')
    setError(null)
    try {
      await sendFeedback(analysis.analysis_id, {
        useful,
        chosen_model: chosen === NOT_DECIDED ? null : chosen,
        chosen_model_other: chosen === OTHER ? other.trim() || null : null,
      })
      setState('saved')
    } catch (err) {
      setError(t(`errors.${errorCode(err)}`))
      setState('idle')
    }
  }

  const yesNo = (value: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={useful === value}
      onClick={() => {
        setUseful(useful === value ? null : value)
        setState('idle')
      }}
      className={cx(
        'min-h-11 cursor-pointer rounded-full border px-5 text-sm font-semibold',
        useful === value
          ? 'border-wine bg-wine text-white'
          : value
            ? 'border-wine bg-white text-wine'
            : 'border-sand bg-white text-text',
      )}
    >
      {label}
    </button>
  )

  return (
    <section aria-labelledby="fb" className="card flex flex-col gap-4 rounded-[18px] px-6 py-[22px]">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2.5">
          <h2 id="fb" className="m-0 font-brand text-lg font-semibold">
            {t('results.was_this_analysis_useful')}
          </h2>
          <div className="flex gap-2">
            {yesNo(true, t('common.yes'))}
            {yesNo(false, t('common.no'))}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="chosen" className="text-sm font-semibold">
            {t('results.which_model_did_you')}
          </label>
          <select
            id="chosen"
            value={chosen}
            onChange={(event) => {
              setChosen(event.target.value)
              setState('idle')
            }}
            className="min-h-11 min-w-[220px] rounded-[10px] border border-sand bg-white px-3 text-[15px]"
          >
            <option value={NOT_DECIDED}>{t('results.not_decided_yet')}</option>
            {options.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
            <option value={OTHER}>{t('results.another_model')}</option>
          </select>
        </div>
        {chosen === OTHER && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="chosen-other" className="text-sm font-semibold">
              {t('results.other_model_name')}
            </label>
            <input
              id="chosen-other"
              value={other}
              maxLength={100}
              onChange={(event) => setOther(event.target.value)}
              className="min-h-11 rounded-[10px] border border-sand bg-white px-3 text-[15px]"
            />
          </div>
        )}
        <Button variant="dark" disabled={state === 'busy'} onClick={() => void onSend()}>
          {t('results.send')}
        </Button>
      </div>
      {state === 'saved' && <Alert tone="success">{t('results.feedback_saved')}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
    </section>
  )
}
