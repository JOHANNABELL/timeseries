import { useTranslation } from 'react-i18next'
import type { Language } from '../../i18n'
import { cx } from '../../lib/cx'

// FR d'abord, comme dans les maquettes.
const ORDER: Language[] = ['fr', 'en']

/** Choix FR / EN des maquettes. `onDark` : version pour fond sombre (page de connexion). */
export function LanguageSwitch({ onDark = false }: { onDark?: boolean }) {
  const { t, i18n } = useTranslation()
  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className={cx(
        'flex self-center overflow-hidden rounded-full border',
        onDark ? 'border-white/50' : 'border-sand',
      )}
    >
      {ORDER.map((language) => {
        const active = i18n.resolvedLanguage === language
        return (
          <button
            key={language}
            type="button"
            lang={language}
            aria-pressed={active}
            onClick={() => void i18n.changeLanguage(language)}
            className={cx(
              'min-h-9 cursor-pointer border-0 px-3.5 text-[13px] font-semibold uppercase',
              active
                ? 'bg-wine text-white'
                : onDark
                  ? 'bg-transparent text-white'
                  : 'bg-white text-text-muted',
            )}
          >
            {language}
          </button>
        )
      })}
    </div>
  )
}
