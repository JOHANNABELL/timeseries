// Étape 0 : page provisoire qui vérifie la charte et le changement de langue.
// Elle sera remplacée par le routeur et les vraies pages aux étapes suivantes.
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from './i18n'

export default function App() {
  const { t, i18n } = useTranslation()

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-6 py-16">
      <p className="font-brand text-sm font-semibold tracking-widest text-wine uppercase">
        {t('common.brand')}
      </p>
      <h1 className="font-display text-4xl text-ink">{t('home.time_series_prediction_models')}</h1>
      <p className="text-lg text-text-soft">{t('home.a_decision_tool_for')}</p>

      <div role="group" aria-label={t('common.language')} className="flex gap-2">
        {LANGUAGES.map((language) => {
          const active = i18n.resolvedLanguage === language
          return (
            <button
              key={language}
              type="button"
              aria-pressed={active}
              onClick={() => void i18n.changeLanguage(language)}
              className={
                'rounded-full border px-4 py-1.5 text-sm font-semibold uppercase ' +
                (active ? 'border-wine bg-wine text-white' : 'border-sand bg-white text-text')
              }
            >
              {language}
            </button>
          )
        })}
      </div>
    </main>
  )
}
