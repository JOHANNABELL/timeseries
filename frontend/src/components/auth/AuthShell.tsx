// Mise en page des écrans de compte : panneau bordeaux à gauche, formulaire à droite.
import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Logo } from '../brand/Logo'
import { LanguageSwitch } from '../layout/LanguageSwitch'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { SkipLink } from '../layout/PageLayout'

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation()
  useDocumentTitle(title)
  return (
    <div className="flex min-h-screen flex-wrap text-ink">
      <SkipLink />
      <aside className="box-border flex min-h-80 flex-[1_1_420px] flex-col justify-between gap-10 bg-[linear-gradient(160deg,#3B2317_0%,#5A2A22_50%,#7A1F35_100%)] p-6 text-white min-[761px]:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link to="/" className="flex items-center no-underline">
            <Logo tone="light" label={t('common.brand')} />
          </Link>
          <LanguageSwitch onDark />
        </div>
        <div className="flex max-w-[440px] flex-col gap-4">
          <p className="rise m-0 font-brand text-4xl leading-[1.15] font-bold">
            {t('auth.three_justified_models_instead')}
          </p>
          <p className="m-0 text-[17px] leading-relaxed text-blush">{t('auth.create_your_account_to')}</p>
          <svg aria-hidden="true" width="400" height="90" viewBox="0 0 400 90" className="max-w-full">
            <path
              className="wave"
              d="M0 70 C40 68 60 34 100 40 S160 76 200 58 S260 16 300 26"
              fill="none"
              stroke="#F3E6E0"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M300 26 S350 56 400 30"
              fill="none"
              stroke="#E8B4A0"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <p className="m-0 text-sm text-[#E9D6CE]">
          {t('auth.the_documentation_is_open')}{' '}
          <Link to="/docs" className="font-semibold text-white hover:text-blush">
            {t('auth.read_it')}
          </Link>
        </p>
      </aside>
      <main
        id="content"
        tabIndex={-1}
        className="box-border flex min-w-0 flex-[999_1_560px] items-center justify-center bg-cream px-6 py-12 outline-none"
      >
        <div className="flex w-full max-w-[460px] flex-col gap-5">{children}</div>
      </main>
    </div>
  )
}

/** Carte blanche d'un formulaire ou d'un message de compte. */
export function AuthCard({
  children,
  centered = false,
  as: Tag = 'section',
  onSubmit,
}: {
  children: ReactNode
  centered?: boolean
  as?: 'section' | 'form'
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <Tag
      onSubmit={onSubmit}
      noValidate={Tag === 'form' ? true : undefined}
      className={
        'rise flex flex-col gap-[18px] rounded-[20px] border border-sand-light bg-white p-8 ' +
        (centered ? 'items-center gap-4 text-center' : '')
      }
    >
      {children}
    </Tag>
  )
}

export function AuthHeading({ title, text }: { title: string; text?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="m-0 font-brand text-[26px] font-semibold">{title}</h1>
      {text && <p className="m-0 text-[15px] leading-normal text-text-muted">{text}</p>}
    </div>
  )
}

export function MailIcon({ kind }: { kind: 'mail' | 'sent' }) {
  return (
    <svg
      aria-hidden="true"
      width="56"
      height="56"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#7A1F35"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'mail' ? (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </>
      ) : (
        <>
          <path d="M22 2L11 13" />
          <path d="M22 2l-7 20-4-9-9-4z" />
        </>
      )}
    </svg>
  )
}
