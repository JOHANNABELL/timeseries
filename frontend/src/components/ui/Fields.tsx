// Champs de formulaire : texte, case à cocher, choix en pastilles.
import { useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../lib/cx'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  /** Message d'erreur déjà traduit ; relié au champ par aria-describedby. */
  error?: string
  /** Élément affiché à droite du libellé (ex. « Mot de passe oublié ? »). */
  aside?: ReactNode
}

export function TextField({ label, error, aside, id, className, ...rest }: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errorId = `${inputId}-error`
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {label}
        </label>
        {aside}
      </div>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cx(
          'min-h-12 rounded-[10px] border bg-white px-3.5 text-base',
          error ? 'border-wine' : 'border-sand',
        )}
        {...rest}
      />
      {error && (
        <p id={errorId} className="m-0 text-sm text-wine">
          {error}
        </p>
      )}
    </div>
  )
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  error?: string
}

export function Checkbox({ label, error, className, ...rest }: CheckboxProps) {
  const errorId = useId()
  return (
    <div className={cx('flex flex-col gap-1', className)}>
      <label className="flex min-h-10 items-start gap-2.5 text-[15px] leading-normal">
        <input
          type="checkbox"
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 size-5 flex-none accent-wine"
          {...rest}
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={errorId} className="m-0 text-sm text-wine">
          {error}
        </p>
      )}
    </div>
  )
}

export interface PillOption {
  value: string
  label: string
}

interface RadioPillsProps {
  label: string
  options: PillOption[]
  value: string
  onChange: (value: string) => void
}

/** Groupe de choix exclusifs en pastilles (role radiogroup), navigable aux flèches. */
export function RadioPills({ label, options, value, onChange }: RadioPillsProps) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const move = (index: number) => {
    const target = (index + options.length) % options.length
    onChange(options[target].value)
    // Le focus suit la sélection, comme pour des boutons radio natifs.
    buttons.current[target]?.focus()
  }
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option, index) => {
        const checked = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked || (!value && index === 0) ? 0 : -1}
            ref={(element) => {
              buttons.current[index] = element
            }}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                event.preventDefault()
                move(index + 1)
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                event.preventDefault()
                move(index - 1)
              }
            }}
            className={cx(
              'min-h-10 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors',
              checked ? 'border-wine bg-wine text-white' : 'border-sand bg-white text-text hover:border-wine',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
