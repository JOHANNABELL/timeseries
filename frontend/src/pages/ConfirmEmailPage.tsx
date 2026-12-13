// Page ouverte par le lien de confirmation reçu par email : /confirm-email?token=…
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { errorCode } from '../api/httpClient'
import { AuthCard, AuthShell, MailIcon } from '../components/auth/AuthShell'
import { ButtonLink } from '../components/ui/Button'
import { Alert, Spinner } from '../components/ui/Feedback'
import { useAuth } from '../contexts/AuthContext'

type State = { kind: 'working' } | { kind: 'done' } | { kind: 'error'; code: string }

export default function ConfirmEmailPage() {
  const { t } = useTranslation()
  const { confirmEmail } = useAuth()
  const [params] = useSearchParams()
  const token = params.get('token')
  const [state, setState] = useState<State>(token ? { kind: 'working' } : { kind: 'error', code: 'missing' })
  // Le jeton est à usage unique : ne l'envoyer qu'une fois, même si React monte la page deux fois en développement.
  const sent = useRef(false)

  useEffect(() => {
    if (!token || sent.current) return
    sent.current = true
    confirmEmail(token)
      .then(() => setState({ kind: 'done' }))
      .catch((error: unknown) => setState({ kind: 'error', code: errorCode(error) }))
  }, [token, confirmEmail])

  return (
    <AuthShell title={t('auth.confirm_your_email')}>
      <AuthCard centered>
        <MailIcon kind="mail" />
        <h1 className="m-0 font-brand text-[26px] font-semibold">{t('auth.confirm_your_email')}</h1>
        {state.kind === 'working' && <Spinner label={t('auth.confirming')} />}
        {state.kind === 'done' && (
          <>
            <Alert tone="success">{t('auth.email_confirmed')}</Alert>
            <ButtonLink to="/auth?tab=signin&confirmed=1" size="lg">
              {t('common.nav.sign_in')}
            </ButtonLink>
          </>
        )}
        {state.kind === 'error' && (
          <>
            <Alert tone="error">
              {state.code === 'missing' ? t('auth.link_missing') : t(`errors.${state.code}`)}
            </Alert>
            <ButtonLink to="/auth?tab=signin" variant="outline">
              {t('auth.back_to_sign_in')}
            </ButtonLink>
          </>
        )}
      </AuthCard>
    </AuthShell>
  )
}
