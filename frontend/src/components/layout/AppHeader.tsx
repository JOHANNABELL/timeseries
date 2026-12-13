// En-tête commun : logo, navigation (onglet actif en bordeaux), langue, compte ; menu ☰ sous 760 px.
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../../contexts/AuthContext'
import { cx } from '../../lib/cx'
import { Logo } from '../brand/Logo'
import { AccountMenu } from './AccountMenu'
import { LanguageSwitch } from './LanguageSwitch'

interface NavItem {
  to: string
  label: string
  /** Visible dans la barre sur grand écran ; sinon seulement dans le menu ☰. */
  desktop: boolean
}

function useNavItems(): NavItem[] {
  const { t } = useTranslation()
  const { status } = useAuth()
  if (status === 'signedIn') {
    return [
      { to: '/analysis/new', label: t('common.nav.choose_model'), desktop: true },
      { to: '/analyses', label: t('common.nav.my_analyses'), desktop: true },
      { to: '/matrix', label: t('common.nav.matrix'), desktop: true },
      { to: '/docs', label: t('common.nav.docs'), desktop: true },
    ]
  }
  // Visiteur : la barre ne montre que la documentation, comme sur la maquette de l'accueil.
  return [
    { to: '/analysis/new', label: t('common.nav.choose_model'), desktop: false },
    { to: '/matrix', label: t('common.nav.matrix'), desktop: false },
    { to: '/docs', label: t('common.nav.docs'), desktop: true },
  ]
}

const pill = ({ isActive }: { isActive: boolean }) =>
  cx(
    'inline-flex min-h-11 items-center rounded-full px-3.5 py-2.5 no-underline transition-colors',
    isActive
      ? 'bg-wine font-semibold text-white hover:text-white'
      : 'font-medium text-text hover:bg-wine-soft hover:text-wine',
  )

export function AppHeader() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const items = useNavItems()
  const signedIn = status === 'signedIn'

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-sand-light bg-white px-4 py-3 min-[761px]:px-10 min-[761px]:py-4">
      <Link to={signedIn ? '/home' : '/'} className="flex items-center no-underline">
        <Logo label={t('common.brand')} />
      </Link>

      <nav
        aria-label={t('common.main')}
        className="hidden flex-wrap items-center gap-2 text-[15px] min-[761px]:flex"
      >
        {items
          .filter((item) => item.desktop)
          .map((item) => (
            <NavLink key={item.to} to={item.to} className={pill}>
              {item.label}
            </NavLink>
          ))}
        <LanguageSwitch />
        {signedIn ? (
          <AccountMenu />
        ) : (
          status === 'signedOut' && (
            <Link
              to="/auth?tab=signin"
              className="inline-flex min-h-11 items-center rounded-[10px] border border-wine px-[18px] font-semibold no-underline"
            >
              {t('common.nav.sign_in')}
            </Link>
          )
        )}
      </nav>

      <div className="flex items-center gap-2 min-[761px]:hidden">
        {signedIn && <AccountMenu />}
        <MobileMenu items={items} signedIn={signedIn} />
      </div>
    </header>
  )
}

function MobileMenu({ items, signedIn }: { items: NavItem[]; signedIn: boolean }) {
  const { t } = useTranslation()
  const details = useRef<HTMLDetailsElement>(null)
  const location = useLocation()

  // Refermer le menu après chaque changement de page.
  useEffect(() => {
    if (details.current) details.current.open = false
  }, [location.pathname])

  return (
    <details ref={details} className="relative">
      <summary
        aria-label={t('common.menu')}
        className="flex size-11 items-center justify-center rounded-[10px] border border-sand bg-white"
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#4A2C1D"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </summary>
      <nav
        aria-label={t('common.main')}
        className="absolute top-[52px] right-0 z-30 flex w-[260px] flex-col gap-0.5 rounded-[14px] border border-sand-light bg-white p-2 text-[15px] shadow-[0_16px_40px_rgba(59,35,23,.18)]"
      >
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cx(
                'flex min-h-11 items-center rounded-[10px] px-3.5 py-3 no-underline',
                isActive ? 'bg-wine font-semibold text-white hover:text-white' : 'font-medium text-text',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
        {!signedIn && (
          <Link
            to="/auth?tab=signin"
            className="flex min-h-11 items-center px-3.5 py-3 font-semibold no-underline"
          >
            {t('common.nav.sign_in')}
          </Link>
        )}
        <div className="flex px-1.5 pt-2 pb-1">
          <LanguageSwitch />
        </div>
      </nav>
    </details>
  )
}
