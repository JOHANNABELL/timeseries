// Menu du compte (pastille avec les initiales) : email, déconnexion, suppression du compte.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { errorCode } from '../../api/httpClient'
import { useAuth } from '../../contexts/AuthContext'
import { Button } from '../ui/Button'
import { Alert } from '../ui/Feedback'
import { TextField } from '../ui/Fields'

function initials(email: string): string {
  const name = email.split('@')[0] ?? ''
  const parts = name.split(/[._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
  return letters.toUpperCase()
}

export function AccountMenu() {
  const { t } = useTranslation()
  const { user, signout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const menuId = useId()
  const root = useRef<HTMLDivElement>(null)

  // Fermer au clic à l'extérieur et avec Échap.
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null

  const onSignout = async () => {
    setOpen(false)
    // Quitter d'abord la page connectée : sinon la garde des pages protégées renverrait vers la connexion.
    navigate('/')
    await signout()
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={t('common.account_menu')}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="size-11 cursor-pointer rounded-full border border-sand bg-linen text-[15px] font-semibold text-brown"
      >
        {initials(user.email)}
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute top-[52px] right-0 z-30 flex w-72 flex-col gap-1 rounded-[14px] border border-sand-light bg-white p-2 shadow-[0_16px_40px_rgba(59,35,23,.18)]"
        >
          <p className="m-0 px-3 py-2 text-sm text-text-muted">
            {t('common.signed_in_as')}
            <br />
            <strong className="break-all text-ink">{user.email}</strong>
          </p>
          <button
            type="button"
            onClick={() => void onSignout()}
            className="min-h-11 cursor-pointer rounded-[10px] border-0 bg-transparent px-3 text-left text-[15px] font-medium text-text hover:bg-wine-soft hover:text-wine"
          >
            {t('common.sign_out')}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              setConfirming(true)
            }}
            className="min-h-11 cursor-pointer rounded-[10px] border-0 bg-transparent px-3 text-left text-sm text-wine hover:bg-wine-soft"
          >
            {t('common.delete_account')}
          </button>
        </div>
      )}
      {confirming && <DeleteAccountDialog onClose={() => setConfirming(false)} />}
    </div>
  )
}

function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const { deleteAccount } = useAuth()
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // <dialog> natif : piège le focus, Échap ferme, le reste de la page devient inerte.
  useEffect(() => {
    const element = dialog.current
    element?.showModal?.()
    return () => element?.close?.()
  }, [])

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(password, () => navigate('/'))
    } catch (err) {
      setError(t(`errors.${errorCode(err)}`))
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[min(440px,calc(100%-32px))] rounded-[20px] border border-sand-light p-0 backdrop:bg-ink/40"
    >
      <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4 p-7">
        <h2 id={titleId} className="m-0 font-brand text-[22px] font-semibold">
          {t('common.delete_account')}
        </h2>
        <p className="m-0 text-[15px] leading-relaxed text-text-soft">{t('common.delete_account_text')}</p>
        {error && <Alert tone="error">{error}</Alert>}
        <TextField
          label={t('auth.password')}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="quiet" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="dark" disabled={busy || !password}>
            {t('common.confirm_delete')}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
