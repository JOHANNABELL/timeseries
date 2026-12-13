// 2 · Connexion : se connecter, créer un compte, email de confirmation, mot de passe oublié, lien envoyé.
// Le nouveau mot de passe se choisit sur /reset-password, ouvert depuis l'email.
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { AuthCard, AuthHeading, AuthShell, MailIcon } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Feedback'
import { Checkbox, TextField } from '../components/ui/Fields'
import { Segmented } from '../components/ui/Segmented'
import { useAuth } from '../contexts/AuthContext'
import { useFormErrors } from '../lib/useFormErrors'

type View = 'signin' | 'signup' | 'confirm' | 'forgot' | 'sent'

export default function AuthPage({ initialView }: { initialView?: View }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'signup' ? 'signup' : 'signin'
  const [view, setView] = useState<View>(initialView ?? tab)
  const [email, setEmail] = useState('')

  const go = (next: View) => {
    setView(next)
    if (next === 'signin' || next === 'signup') {
      const updated = new URLSearchParams(params)
      updated.set('tab', next)
      updated.delete('changed')
      updated.delete('confirmed')
      setParams(updated, { replace: true })
    }
  }

  const titles: Record<View, string> = {
    signin: t('common.nav.sign_in'),
    signup: t('auth.create_an_account'),
    confirm: t('auth.confirm_your_email'),
    forgot: t('auth.reset_your_password'),
    sent: t('auth.check_your_inbox'),
  }

  return (
    <AuthShell title={titles[view]}>
      {(view === 'signin' || view === 'signup') && (
        <Segmented
          label={t('common.account')}
          value={view}
          onChange={go}
          controls="auth-panel"
          options={[
            { value: 'signin', label: t('common.nav.sign_in') },
            { value: 'signup', label: t('auth.create_an_account') },
          ]}
        />
      )}
      <div id="auth-panel" role={view === 'signin' || view === 'signup' ? 'tabpanel' : undefined}>
        {view === 'signin' && <SignInForm email={email} setEmail={setEmail} go={go} />}
        {view === 'signup' && <SignUpForm email={email} setEmail={setEmail} go={go} />}
        {view === 'confirm' && <ConfirmNotice email={email} go={go} />}
        {view === 'forgot' && <ForgotForm email={email} setEmail={setEmail} go={go} />}
        {view === 'sent' && <SentNotice go={go} />}
      </div>
    </AuthShell>
  )
}

interface ViewProps {
  email: string
  setEmail: (value: string) => void
  go: (view: View) => void
}

function SignInForm({ email, setEmail, go }: ViewProps) {
  const { t } = useTranslation()
  const { signin, resendConfirmation } = useAuth()
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [resent, setResent] = useState(false)
  const { errors, fromError, clear } = useFormErrors()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    clear()
    try {
      // La redirection vers la page demandée est faite par GuestOnlyRoute dès que la session est ouverte.
      await signin(email, password)
    } catch (error) {
      fromError(error)
      setBusy(false)
    }
  }

  return (
    <AuthCard as="form" onSubmit={(event) => void onSubmit(event)}>
      {params.get('changed') && <Alert tone="success">{t('auth.your_password_has_been')}</Alert>}
      {params.get('confirmed') && <Alert tone="success">{t('auth.email_confirmed')}</Alert>}
      <AuthHeading title={t('auth.welcome_back')} text={t('auth.sign_in_to_continue')} />
      {errors.general && <Alert tone="error">{errors.general}</Alert>}
      {errors.code === 'EMAIL_NOT_CONFIRMED' &&
        (resent ? (
          <Alert tone="success">{t('auth.resend_done')}</Alert>
        ) : (
          <Button
            variant="outline"
            onClick={() => void resendConfirmation(email).then(() => setResent(true))}
          >
            {t('auth.not_confirmed_resend')}
          </Button>
        ))}
      <TextField
        label={t('auth.email')}
        type="email"
        autoComplete="email"
        required
        placeholder={t('auth.you_company_com')}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <TextField
        label={t('auth.password')}
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        aside={
          <Button variant="link" onClick={() => go('forgot')}>
            {t('auth.forgot_password')}
          </Button>
        }
      />
      <Button type="submit" size="lg" disabled={busy}>
        {t('common.nav.sign_in')}
      </Button>
      <p className="m-0 text-center text-sm text-text-muted">
        {t('auth.no_account_yet')}{' '}
        <Button variant="link" onClick={() => go('signup')}>
          {t('auth.create_one')}
        </Button>
      </p>
    </AuthCard>
  )
}

function SignUpForm({ email, setEmail, go }: ViewProps) {
  const { t } = useTranslation()
  const { signup } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const { errors, fromError, clear } = useFormErrors()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    clear()
    try {
      await signup({ email, password, password_confirmation: confirmation, consent })
      go('confirm')
    } catch (error) {
      fromError(error)
      setBusy(false)
    }
  }

  return (
    <AuthCard as="form" onSubmit={(event) => void onSubmit(event)}>
      <AuthHeading title={t('auth.create_your_account')} text={t('auth.we_will_send_you')} />
      {errors.general && <Alert tone="error">{errors.general}</Alert>}
      <TextField
        label={t('auth.email')}
        type="email"
        autoComplete="email"
        required
        placeholder={t('auth.you_company_com')}
        value={email}
        error={errors.fields.email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <TextField
        label={t('auth.password')}
        type="password"
        autoComplete="new-password"
        required
        placeholder={t('auth.at_least_12_characters')}
        value={password}
        error={errors.fields.password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <TextField
        label={t('auth.confirm_password')}
        type="password"
        autoComplete="new-password"
        required
        value={confirmation}
        error={errors.fields.password_confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
      <Checkbox
        label={t('auth.i_agree_that_my')}
        checked={consent}
        error={errors.fields.consent}
        onChange={(event) => setConsent(event.target.checked)}
      />
      <Button type="submit" size="lg" disabled={busy}>
        {t('auth.create_my_account')}
      </Button>
      <p className="m-0 text-center text-sm text-text-muted">
        {t('auth.already_have_an_account')}{' '}
        <Button variant="link" onClick={() => go('signin')}>
          {t('common.nav.sign_in')}
        </Button>
      </p>
    </AuthCard>
  )
}

function ConfirmNotice({ email, go }: Pick<ViewProps, 'email' | 'go'>) {
  const { t } = useTranslation()
  const { resendConfirmation } = useAuth()
  const [resent, setResent] = useState(false)
  return (
    <AuthCard centered>
      <MailIcon kind="mail" />
      <h1 className="m-0 font-brand text-[26px] font-semibold">{t('auth.confirm_your_email')}</h1>
      <p className="m-0 text-[15px] leading-relaxed text-text-soft">{t('auth.we_sent_a_link')}</p>
      {resent ? (
        <Alert tone="success">{t('auth.resend_done')}</Alert>
      ) : (
        <Button variant="outline" onClick={() => void resendConfirmation(email).then(() => setResent(true))}>
          {t('auth.resend_the_email')}
        </Button>
      )}
      <Button variant="link" onClick={() => go('signin')}>
        {t('auth.back_to_sign_in')}
      </Button>
    </AuthCard>
  )
}

function ForgotForm({ email, setEmail, go }: ViewProps) {
  const { t } = useTranslation()
  const { forgotPassword } = useAuth()
  const [busy, setBusy] = useState(false)
  const { errors, fromError, clear } = useFormErrors()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    clear()
    try {
      await forgotPassword(email)
      go('sent')
    } catch (error) {
      fromError(error)
      setBusy(false)
    }
  }

  return (
    <AuthCard as="form" onSubmit={(event) => void onSubmit(event)}>
      <AuthHeading title={t('auth.reset_your_password')} text={t('auth.enter_the_email_of')} />
      {errors.general && <Alert tone="error">{errors.general}</Alert>}
      <TextField
        label={t('auth.email')}
        type="email"
        autoComplete="email"
        required
        placeholder={t('auth.you_company_com')}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Button type="submit" size="lg" disabled={busy}>
        {t('auth.send_the_reset_link')}
      </Button>
      <Button variant="link" className="self-center" onClick={() => go('signin')}>
        {t('auth.back_to_sign_in')}
      </Button>
    </AuthCard>
  )
}

function SentNotice({ go }: Pick<ViewProps, 'go'>) {
  const { t } = useTranslation()
  return (
    <AuthCard centered>
      <MailIcon kind="sent" />
      <h1 className="m-0 font-brand text-[26px] font-semibold">{t('auth.check_your_inbox')}</h1>
      <p className="m-0 text-[15px] leading-relaxed text-text-soft">{t('auth.if_an_account_exists')}</p>
      <Button variant="link" onClick={() => go('signin')}>
        {t('auth.back_to_sign_in')}
      </Button>
    </AuthCard>
  )
}
