// Gabarit des pages : lien d'évitement, en-tête, contenu, pied de page facultatif.
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { AppHeader } from './AppHeader'

interface PageLayoutProps {
  /** Titre de l'onglet du navigateur (déjà traduit). */
  title: string
  children: ReactNode
  footer?: boolean
}

export function PageLayout({ title, children, footer = false }: PageLayoutProps) {
  const { t } = useTranslation()
  useDocumentTitle(title)
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SkipLink />
      <div className="print:hidden">
        <AppHeader />
      </div>
      <main id="content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      {footer && (
        <footer className="mt-auto flex flex-wrap justify-between gap-3 border-t border-sand-light bg-white px-4 py-6 text-sm text-text-muted min-[761px]:px-10">
          <span>{t('home.ts_time_series_prediction')}</span>
          <Link to="/docs">{t('home.read_the_documentation')}</Link>
        </footer>
      )}
    </div>
  )
}

export function SkipLink() {
  const { t } = useTranslation()
  return (
    <a
      href="#content"
      className="sr-only z-50 rounded-lg bg-wine px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:text-white"
    >
      {t('common.skip_to_content')}
    </a>
  )
}
