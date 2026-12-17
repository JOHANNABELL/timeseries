// 6 · Documentation : sommaire dépliable (latéral sur grand écran, menu en haut sur mobile),
// vue générale ou technique gardée dans l'adresse (?level=technical), pages précédente et suivante, avis.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { DocBlocks, type DocGroup, type DocPage } from '../components/docs/DocBlocks'
import { PageLayout } from '../components/layout/PageLayout'
import { Segmented } from '../components/ui/Segmented'
import { useData } from '../contexts/DataContext'
import { cx } from '../lib/cx'

type Level = 'general' | 'technical'

export default function DocsPage() {
  const { t } = useTranslation()
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const { catalog, loadCatalog } = useData()

  const groups = t('docs.groups', { returnObjects: true }) as DocGroup[]
  const pages = t('docs.pages', { returnObjects: true }) as Record<string, DocPage>
  const order = groups.flatMap((g) => g.pages)
  const level: Level = params.get('level') === 'technical' ? 'technical' : 'general'

  // Version de la matrice pour la note sous « meilleur modèle » ; la page s'affiche sans elle si le serveur ne répond pas.
  useEffect(() => {
    loadCatalog().catch(() => undefined)
  }, [loadCatalog])

  if (!slug || !pages[slug]) return <Navigate to={`/docs/${order[0]}`} replace />

  const page = pages[slug]
  const group = groups.find((g) => g.pages.includes(slug))
  const index = order.indexOf(slug)
  const prev = index > 0 ? order[index - 1] : null
  const next = index < order.length - 1 ? order[index + 1] : null
  const blocks = (level === 'technical' ? page.technical : page.general) ?? []
  const keepLevel = level === 'technical' ? '?level=technical' : ''

  const setLevel = (value: Level) => {
    const updated = new URLSearchParams(params)
    if (value === 'technical') updated.set('level', 'technical')
    else updated.delete('level')
    setParams(updated, { replace: true })
  }

  const toc = <DocsNav groups={groups} pages={pages} current={slug} suffix={keepLevel} />

  return (
    <PageLayout title={page.title}>
      <div className="mx-auto box-border flex w-full max-w-[1280px] flex-wrap items-start gap-8 px-6 pt-8 pb-16">
        <details className="flex-[1_1_100%] rounded-[14px] border border-sand-light bg-white px-4 py-1 min-[761px]:hidden">
          <summary className="flex min-h-[52px] items-center justify-between text-[15px] font-semibold">
            <span>
              {t('docs.browse_the_documentation')}{' '}
              <span className="font-medium text-wine">· {page.title}</span>
            </span>
            <Chevron />
          </summary>
          <div className="pb-3">{toc}</div>
        </details>
        <div className="hidden min-w-0 flex-[1_1_240px] min-[761px]:block">{toc}</div>

        <article className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
          <div className="rise card flex flex-col gap-4 p-5 min-[761px]:px-9 min-[761px]:py-8">
            <nav aria-label={t('common.breadcrumb')} className="text-[13px] text-text-muted">
              {group?.title} › <span aria-current="page">{page.title}</span>
            </nav>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="m-0 font-brand text-4xl font-bold">{page.title}</h1>
              <Segmented
                label={t('docs.level_of_detail')}
                value={level}
                onChange={setLevel}
                controls="doc-body"
                size="sm"
                options={[
                  { value: 'general', label: t('docs.general') },
                  { value: 'technical', label: t('docs.technical') },
                ]}
              />
            </div>
          </div>

          <section
            id="doc-body"
            role="tabpanel"
            className="rise d1 card flex flex-col gap-4 p-5 min-[761px]:px-9 min-[761px]:py-7"
          >
            <DocBlocks blocks={blocks} matrixVersion={catalog?.matrix_version.number} />
          </section>

          <div className="card rounded-[18px] px-5 py-4 text-[15px] min-[761px]:px-9">
            <DocFeedback key={slug} slug={slug} level={level} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-2 text-[15px]">
            {prev ? (
              <Link to={`/docs/${prev}${keepLevel}`} className="font-semibold no-underline" rel="prev">
                ← {pages[prev]?.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={`/docs/${next}${keepLevel}`} className="font-semibold no-underline" rel="next">
                {pages[next]?.title} →
              </Link>
            ) : (
              <span />
            )}
          </div>
        </article>
      </div>
    </PageLayout>
  )
}

function Chevron() {
  return (
    <svg
      className="chev"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#7A1F35"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function DocsNav({
  groups,
  pages,
  current,
  suffix,
}: {
  groups: DocGroup[]
  pages: Record<string, DocPage>
  current: string
  suffix: string
}) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('common.nav.docs')} className="flex flex-col gap-4 text-sm">
      {groups.map((group) => (
        <details key={group.key} open className="flex flex-col gap-0.5">
          <summary className="flex min-h-10 items-center justify-between text-xs font-semibold tracking-[0.6px] text-text-muted uppercase">
            {group.title}
            <Chevron />
          </summary>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {group.pages.map((slug) => {
              const active = slug === current
              return (
                <li key={slug}>
                  <Link
                    to={`/docs/${slug}${suffix}`}
                    aria-current={active ? 'page' : undefined}
                    className={cx(
                      'block rounded-lg px-3 py-[7px] no-underline transition-[background,padding]',
                      active
                        ? 'bg-wine font-semibold text-white hover:text-white'
                        : 'font-medium text-wine hover:bg-wine-soft hover:pl-3.5',
                    )}
                  >
                    {pages[slug]?.title ?? slug}
                  </Link>
                </li>
              )
            })}
            {group.key === 'further' && (
              <li>
                <Link to="/matrix" className="block px-3 py-[7px] no-underline">
                  {t('common.nav.matrix')}
                </Link>
              </li>
            )}
          </ul>
        </details>
      ))}
    </nav>
  )
}

const MAX_COMMENT = 1000

function DocFeedback({ slug, level }: { slug: string; level: Level }) {
  const { t } = useTranslation()
  const { sendDocFeedback } = useData()
  // Le composant est recréé à chaque page (key={slug}) : on peut redonner un avis sur la suivante.
  const [helpful, setHelpful] = useState<boolean | null>(null)
  const [comment, setComment] = useState('')
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <span role="status" className="text-text-soft">
        {t('docs.feedback_thanks')}
      </span>
    )
  }
  const send = () => {
    if (helpful === null) return
    // La page est identifiée par sa route, sans « ?level=… » (le niveau est envoyé à part).
    // L'avis est facultatif : en cas d'échec réseau, on remercie quand même sans bloquer la lecture.
    sendDocFeedback({ page: `/docs/${slug}`, helpful, level, comment: comment.trim() || null }).catch(
      () => undefined,
    )
    setSent(true)
  }
  return (
    <div className="flex w-full flex-col gap-3 text-text-soft">
      <span className="flex flex-wrap items-center gap-2.5">
        {t('docs.was_this_page_helpful')}
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={helpful === value}
            onClick={() => setHelpful(value)}
            className={cx(
              'min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-medium',
              helpful === value ? 'border-wine bg-wine text-white' : 'border-sand bg-white',
            )}
          >
            {value ? t('common.yes') : t('common.no')}
          </button>
        ))}
      </span>
      {helpful !== null && (
        <div className="flex flex-col gap-2">
          <label htmlFor="doc-comment" className="text-sm font-semibold text-ink">
            {t('docs.comment_label')}
          </label>
          <textarea
            id="doc-comment"
            value={comment}
            maxLength={MAX_COMMENT}
            rows={3}
            onChange={(event) => setComment(event.target.value)}
            aria-describedby="doc-comment-note"
            className="rounded-[10px] border border-sand bg-white px-3 py-2 text-[15px] text-ink"
          />
          <span id="doc-comment-note" className="text-[13px] text-text-muted">
            {t('docs.comment_note', { max: MAX_COMMENT })}
          </span>
          <button
            type="button"
            onClick={send}
            className="min-h-10 cursor-pointer self-start rounded-full border border-wine bg-white px-4 text-sm font-semibold text-wine"
          >
            {t('docs.send_feedback')}
          </button>
        </div>
      )}
    </div>
  )
}
