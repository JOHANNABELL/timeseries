// Onglets en segments (Connexion / Créer un compte, Général / Technique), avec flèches gauche et droite.
import { cx } from '../../lib/cx'

interface SegmentedProps<T extends string> {
  label: string
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
  /** Identifiant du panneau commandé par ces onglets. */
  controls?: string
  className?: string
  size?: 'md' | 'sm'
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  controls,
  className,
  size = 'md',
}: SegmentedProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={cx('flex rounded-xl bg-linen p-1', className)}>
      {options.map((option, index) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => {
              const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
              if (!step) return
              event.preventDefault()
              const next = options[(index + step + options.length) % options.length]
              onChange(next.value)
              const tabs =
                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
              tabs?.[(index + step + options.length) % options.length]?.focus()
            }}
            className={cx(
              'flex-1 cursor-pointer rounded-[9px] border-0 font-semibold transition-colors',
              size === 'md' ? 'min-h-11 px-4 text-[15px]' : 'min-h-10 px-4 text-sm',
              selected ? 'bg-white text-ink shadow-sm' : 'bg-transparent text-text-soft',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
