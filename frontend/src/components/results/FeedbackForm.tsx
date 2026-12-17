// Bas de la page de résultats : avis de l'utilisateur sur l'analyse.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorCode } from '../../api/httpClient'
import type { Analysis } from '../../api/types'
import { useData } from '../../contexts/DataContext'
import { cx } from '../../lib/cx'
import { useLabels } from '../../lib/labels'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Feedback'

const NOT_DECIDED = ''
const OTHER = 'other'

export function FeedbackForm({ analysis }: { analysis: Analysis }) {
  const { t } = useTranslation()
  const { sendFeedback } = useData()
  const labels = useLabels()
  const initial = analysis.feedback
  const [useful, setUseful] = useState<boolean | null>(initial?.useful ?? null)
  const [chosen, setChosen] = useState<string>(initial?.chosen_model ?? NOT_DECIDED)
  const [other, setOther] = useState(initial?.chosen_model_other ?? '')
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)

  // Choix proposés : les modèles dans l'ordre du classement, puis les autres modèles de la matrice.
  const options = [
    ...new Set([...analysis.result.classement.flatMap((p) => p.modeles), ...Object.keys(analysis.models)]),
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
    <section
      aria-labelledby="fb"
      className="card flex flex-col gap-4 rounded-[18px] px-6 py-[22px] print:hidden"
    >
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
                {labels.model(model)}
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
