// 1 · Accueil public : héros avec vidéo, les trois étapes, les trois atouts.
import { useTranslation } from 'react-i18next'
import { Logo } from '../components/brand/Logo'
import { ButtonLink } from '../components/ui/Button'
import { PageLayout } from '../components/layout/PageLayout'
import { useAuth } from '../contexts/AuthContext'

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/** Certains navigateurs ne lancent une vidéo automatique que si elle est muette : on le force, puis on la lance. */
function startMuted(video: HTMLVideoElement | null) {
  if (!video) return
  video.muted = true
  video.play()?.catch(() => undefined)
}

export default function LandingPage() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const startTo = status === 'signedIn' ? '/analysis/new' : '/auth?tab=signup'

  const steps = [
    ['describe_your_series_and', 'enter_the_characteristics_of'],
    ['choose_your_models', 'select_the_models_you'],
    ['launch_the_matrix', 'get_your_top_3'],
  ] as const
  const strengths = [
    ['evidence_not_guesses', 'every_recommendation_comes_with'],
    ['less_compute_less_time', 'test_three_justified_models'],
    ['open_and_traceable', 'open_source_code_and'],
  ] as const

  return (
    <PageLayout title={t('home.time_series_prediction_models')} footer>
      <section className="relative flex flex-col items-center gap-6 overflow-hidden bg-ink-deep bg-[url(/media/hero-poster.jpg)] bg-cover bg-center px-6 pt-[88px] pb-[120px] text-center text-white">
        {/* Vidéo décorative en boucle, sans son ; masquée si l'utilisateur réduit les animations. */}
        <video
          ref={startMuted}
          className="hero-video absolute inset-0 size-full object-cover"
          src="/media/hero.mp4"
          poster="/media/hero-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,13,0.55)_0%,rgba(59,35,23,0.55)_55%,rgba(122,31,53,0.6)_100%)]"
        />
        <div className="rise relative">
          <Logo tone="light" width={312} />
        </div>
        <h1 className="rise d1 relative m-0 max-w-[900px] font-brand text-[clamp(36px,5vw,64px)] leading-[1.05] font-bold tracking-[-1.5px]">
          {t('home.time_series_prediction_models')}
        </h1>
        <p className="rise d2 relative m-0 max-w-[640px] text-[clamp(18px,2vw,22px)] leading-normal text-blush">
          {t('home.go_faster_mathematically_and')}
        </p>
        <svg
          aria-hidden="true"
          width="520"
          height="80"
          viewBox="0 0 520 80"
          className="relative max-w-full opacity-90"
        >
          <path
            className="wave"
            d="M0 60 C40 58 60 30 100 34 S160 66 200 52 S260 12 300 20 S360 58 400 44 S460 14 520 10"
            fill="none"
            stroke="#F3E6E0"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            className="dash"
            d="M400 44 S460 14 520 10"
            fill="none"
            stroke="#E8B4A0"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          <circle className="pulse-dot" cx="400" cy="44" r="5" fill="#E8B4A0" />
        </svg>
      </section>

      <div className="relative mx-auto -mt-[72px] box-border flex w-full max-w-[1040px] flex-col gap-10 px-6 pb-16">
        <section
          aria-labelledby="what"
          className="rise d3 card flex flex-col gap-8 p-5 shadow-sm min-[761px]:p-10"
        >
          <div className="flex flex-col gap-3">
            <h2 id="what" className="m-0 font-brand text-[28px] font-semibold text-ink">
              {t('home.a_decision_tool_for')}
            </h2>
            <p className="m-0 max-w-[760px] text-[17px] leading-relaxed text-text">
              {t('home.this_decision_tool_helps')}
            </p>
          </div>
          <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-5 p-0">
            {steps.map(([title, text], index) => (
              <li
                key={title}
                className="lift flex flex-col gap-3 rounded-2xl border border-sand-light bg-cream p-6"
              >
                <span
                  aria-hidden="true"
                  className="bg-badge flex size-10 items-center justify-center rounded-full font-brand font-bold text-white"
                >
                  {index + 1}
                </span>
                <h3 className="m-0 text-[17px] font-semibold">{t(`home.${title}`)}</h3>
                <p className="m-0 text-[15px] leading-normal text-text-soft">{t(`home.${text}`)}</p>
              </li>
            ))}
          </ol>
          <div className="flex justify-center">
            <ButtonLink to={startTo} size="lg" className="min-h-14 min-w-[220px] rounded-[14px] px-8 text-lg">
              {t('home.start')}
              <ArrowIcon />
            </ButtonLink>
          </div>
        </section>

        <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {strengths.map(([title, text]) => (
            <div
              key={title}
              className="lift flex flex-col gap-2 rounded-2xl border border-sand-light bg-white p-6"
            >
              <h3 className="m-0 text-base font-semibold text-wine">{t(`home.${title}`)}</h3>
              <p className="m-0 text-[15px] leading-normal text-text-soft">{t(`home.${text}`)}</p>
            </div>
          ))}
        </section>
      </div>
    </PageLayout>
  )
}
