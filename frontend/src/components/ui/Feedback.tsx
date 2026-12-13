// Messages et états : note d'information, alerte, succès, chargement, erreur avec « Réessayer ».
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cx } from '../../lib/cx'

export function InfoIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#7A1F35"
      strokeWidth="2"
      strokeLinecap="round"
      className="mt-0.5 flex-none"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16h.01" />
    </svg>
  )
}

/** Encadré rosé de la charte (« Comment lire un score », « Avant de commencer »…). */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="note"
      className={cx(
        'flex items-start gap-3 rounded-[14px] border border-note-border bg-note px-[18px] py-4 text-sm leading-relaxed text-text',
        className,
      )}
    >
      <InfoIcon />
      <div>{children}</div>
    </div>
  )
}

type Tone = 'success' | 'warning' | 'error'
const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success',
  warning: 'border border-warning-border bg-warning-soft text-warning-text',
  error: 'border border-wine/30 bg-wine-soft text-wine-dark',
}

/** Message d'état. Les erreurs sont annoncées immédiatement (role="alert"), le reste poliment (role="status"). */
export function Alert({
  tone,
  children,
  className,
}: {
  tone: Tone
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx('rounded-xl px-4 py-3 text-sm leading-normal font-medium', tones[tone], className)}
    >
      {children}
    </div>
  )
}

export function Spinner({ label }: { label?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-10 text-text-muted">
      <span
        className="size-5 animate-spin rounded-full border-2 border-sand border-t-wine"
        aria-hidden="true"
      />
      <span>{label ?? t('common.loading')}</span>
    </div>
  )
}

/** Erreur de chargement d'une page, avec un bouton pour réessayer. */
export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert tone="error">{message}</Alert>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-sm font-semibold text-wine underline">
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}
