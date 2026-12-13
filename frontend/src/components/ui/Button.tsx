// Boutons et liens-boutons de la charte.
// primary : dégradé brun-bordeaux animé ; outline : bord bordeaux ; quiet : bord sable ; dark : fond brun ; link : lien souligné.
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '../../lib/cx'

type Variant = 'primary' | 'outline' | 'quiet' | 'dark' | 'link'
type Size = 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-semibold no-underline disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<Variant, string> = {
  primary: 'glow lift bg-cta text-white hover:text-white rounded-xl border-0',
  outline: 'lift rounded-[10px] border border-wine bg-white text-wine hover:text-wine',
  quiet: 'rounded-[10px] border border-sand bg-white text-text hover:text-text',
  dark: 'rounded-[10px] border-0 bg-brown text-white hover:text-white',
  link: 'border-0 bg-transparent p-0 text-sm text-wine underline hover:text-brown',
}

const sizes: Record<Size, string> = {
  md: 'min-h-11 px-[18px] text-sm',
  lg: 'min-h-[52px] px-6 text-base',
}

function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra?: string): string {
  return cx(base, variants[variant], variant === 'link' ? '' : sizes[size], 'cursor-pointer', extra)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant
  size?: Size
}

export function ButtonLink({ variant = 'primary', size = 'md', className, ...rest }: ButtonLinkProps) {
  return (
    <Link
      className={buttonClass(variant, size, typeof className === 'string' ? className : undefined)}
      {...rest}
    />
  )
}
