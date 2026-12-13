// Page ouverte par le lien « mot de passe oublié » : /reset-password?token=…
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { AuthCard, AuthHeading, AuthShell } from '../components/auth/AuthShell'
import { Button, ButtonLink } from '../components/ui/Button'
import { Alert } from '../components/ui/Feedback'
import { TextField } from '../components/ui/Fields'
import { useAuth } from '../contexts/AuthContext'
import { useFormErrors } from '../lib/useFormErrors'

export default function ResetPasswordPage() {
  const { t } = useTranslation()
  const { resetPassword } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const { errors, fromError, clear } = useFormErrors()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!token) return
    setBusy(true)
    clear()
    try {
      await resetPassword({ token, password, password_confirmation: confirmation })
      navigate('/auth?tab=signin&changed=1', { replace: true })
    } catch (error) {
      fromError(error)
      setBusy(false)
    }
  }

  const linkProblem = !token || errors.code === 'TOKEN_INVALID' || errors.code === 'TOKEN_EXPIRED'

  return (
    <AuthShell title={t('auth.choose_a_new_password')}>
      <AuthCard as="form" onSubmit={(event) => void onSubmit(event)}>
        <AuthHeading title={t('auth.choose_a_new_password')} text={t('auth.your_old_password_will')} />
        {!token && <Alert tone="error">{t('auth.link_missing')}</Alert>}
        {errors.general && <Alert tone="error">{errors.general}</Alert>}
        {linkProblem ? (
          <ButtonLink to="/forgot-password" variant="outline">
            {t('auth.ask_new_link')}
          </ButtonLink>
        ) : (
          <>
            <TextField
              label={t('auth.new_password')}
              type="password"
              autoComplete="new-password"
              required
              placeholder={t('auth.at_least_12_characters')}
              value={password}
              error={errors.fields.password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <TextField
              label={t('auth.confirm_new_password')}
              type="password"
              autoComplete="new-password"
              required
              value={confirmation}
              error={errors.fields.password_confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
            <Button type="submit" size="lg" disabled={busy}>
              {t('auth.save_my_new_password')}
            </Button>
          </>
        )}
      </AuthCard>
    </AuthShell>
  )
}
