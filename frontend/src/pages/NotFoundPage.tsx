import { useTranslation } from 'react-i18next'
import { PageLayout } from '../components/layout/PageLayout'
import { ButtonLink } from '../components/ui/Button'
import { useAuth } from '../contexts/AuthContext'

export default function NotFoundPage() {
  const { t } = useTranslation()
  const { status } = useAuth()
  return (
    <PageLayout title={t('common.not_found_title')}>
      <div className="mx-auto flex w-full max-w-[640px] flex-col items-start gap-4 px-6 py-20">
        <p className="m-0 font-brand text-6xl font-bold text-wine" aria-hidden="true">
          404
        </p>
        <h1 className="m-0 font-brand text-3xl font-bold">{t('common.not_found_title')}</h1>
        <p className="m-0 text-base text-text-soft">{t('common.not_found_text')}</p>
        <ButtonLink to={status === 'signedIn' ? '/home' : '/'} variant="outline">
          {t('common.back_home')}
        </ButtonLink>
      </div>
    </PageLayout>
  )
}
