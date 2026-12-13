// 7 · Comment la matrice a été construite : sept étapes cliquables et le détail de l'étape choisie.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { PageLayout } from '../components/layout/PageLayout'
import { useData } from '../contexts/DataContext'
import { cx } from '../lib/cx'

interface Step {
  title: string
  text: string
  output: string
  file: string
  fn: string
  formula?: string
}

export default function MatrixPage() {
  const { t } = useTranslation()
  const { catalog, loadCatalog } = useData()
  const steps = t('matrix.steps_list', { returnObjects: true }) as Step[]
  // L'étape 5 (calcul de la matrice) est ouverte d'abord, comme dans la maquette.
  const [current, setCurrent] = useState(Math.min(4, steps.length - 1))
  const step = steps[current]

  useEffect(() => {
    loadCatalog().catch(() => undefined)
  }, [loadCatalog])

  return (
    <PageLayout title={t('common.nav.matrix')}>
      <div className="mx-auto box-border flex w-full max-w-[1280px] flex-col gap-7 px-6 pt-10 pb-16">
        <div className="flex max-w-[820px] flex-col gap-2">
          <h1 className="m-0 font-brand text-[34px] font-bold">{t('matrix.from_published_studies_to')}</h1>
          <p className="m-0 text-[17px] leading-relaxed text-text">{t('matrix.the_matrix_turns_rankings')}</p>
        </div>

        <ol aria-label={t('matrix.steps')} className="m-0 flex list-none flex-wrap items-stretch gap-3 p-0">
          {steps.map((item, index) => {
            const active = index === current
            return (
              <li key={item.title} className="flex flex-[1_1_150px] items-center gap-3">
                <button
                  type="button"
                  aria-pressed={active}
                  aria-controls="step-detail"
                  onClick={() => setCurrent(index)}
                  className={cx(
                    'lift flex min-h-[120px] flex-1 cursor-pointer flex-col gap-2 rounded-2xl border p-4 text-left',
                    active ? 'border-wine bg-wine text-white' : 'border-sand-light bg-white text-ink',
                  )}
                >
                  <span className="font-brand text-[13px] font-bold uppercase opacity-85">
                    {t('matrix.step_n', { n: index + 1 })}
                  </span>
                  <span className="text-[15px] leading-tight font-semibold">{item.title}</span>
                </button>
                {index < steps.length - 1 && (
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#B89A8A"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="flex-none"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                )}
              </li>
            )
          })}
        </ol>

        {step && (
          <section
            id="step-detail"
            key={current}
            aria-live="polite"
            className="rise card flex flex-wrap gap-6 p-5 min-[761px]:p-8"
          >
            <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-3.5">
              <span className="font-brand text-sm font-bold text-wine uppercase">
                {t('matrix.step_n', { n: current + 1 })}
              </span>
              <h2 className="m-0 font-brand text-[28px] font-bold">{step.title}</h2>
              <p className="m-0 text-base leading-[1.65] text-text">{step.text}</p>
              {step.formula && (
                <div className="rounded-xl border border-sand-light bg-cream px-[18px] py-4 font-mono text-sm leading-[1.8] whitespace-pre-line text-brown-dark">
                  {step.formula}
                </div>
              )}
            </div>
            <div className="bg-deep flex min-w-0 flex-[1_1_280px] flex-col gap-3 rounded-2xl p-5 text-white">
              <span className="text-xs font-semibold tracking-[0.6px] text-blush uppercase">
                {t('matrix.in_the_code')}
              </span>
              <span className="font-mono text-[15px]">{step.file}</span>
              <span className="font-mono text-sm text-blush">{step.fn}</span>
              <span className="mt-auto text-sm leading-normal text-blush">{step.output}</span>
            </div>
          </section>
        )}

        <p className="m-0 text-sm text-text-muted">
          {t('matrix.formulas_of_matrix_version', { version: catalog?.matrix_version.number ?? '—' })}{' '}
          <Link to="/docs/evidence?level=technical">{t('matrix.technical_documentation')}</Link>.
        </p>
      </div>
    </PageLayout>
  )
}
