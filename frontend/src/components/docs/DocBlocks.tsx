// Rendu des blocs d'une page de documentation (fichiers de textes, docs.pages.<slug>.general | technical).
// Types de blocs : h (titre), p (paragraphe), table, cards, note, best (meilleur modèle par variante), code.
import { useTranslation } from 'react-i18next'
import { InfoIcon } from '../ui/Feedback'

export type DocBlock =
  | { type: 'h'; text: string }
  | { type: 'p'; text: string }
  | { type: 'table'; columns: string[]; rows: string[][] }
  | { type: 'cards'; items: Array<{ title: string; text: string; tag?: string }> }
  | { type: 'note'; title: string; text: string }
  | { type: 'best'; items: Array<[string, string]>; foot?: boolean }
  | { type: 'code'; text: string }

export interface DocPage {
  title: string
  general?: DocBlock[]
  technical?: DocBlock[]
}

export interface DocGroup {
  key: string
  title: string
  pages: string[]
}

export function DocBlocks({ blocks, matrixVersion }: { blocks: DocBlock[]; matrixVersion?: number }) {
  const { t } = useTranslation()
  return (
    <>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`
        switch (block.type) {
          case 'h':
            return (
              <h2 key={key} className="mt-2 mb-0 font-brand text-[22px] font-semibold">
                {block.text}
              </h2>
            )
          case 'p':
            return (
              <p key={key} className="m-0 text-base leading-[1.65] text-text">
                {block.text}
              </p>
            )
          case 'table':
            return (
              <div key={key} tabIndex={0} className="overflow-x-auto rounded-[14px] border border-sand-light">
                <table className="ts-table [&_td]:align-top">
                  <thead>
                    <tr>
                      {block.columns.map((column) => (
                        <th key={column} scope="col">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) =>
                          c === 0 ? (
                            <th
                              key={c}
                              scope="row"
                              className="!bg-transparent align-top font-semibold !text-ink"
                            >
                              {cell}
                            </th>
                          ) : (
                            <td key={c}>{cell}</td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'cards':
            return (
              <div key={key} className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
                {block.items.map((item) => (
                  <div
                    key={item.title}
                    className={
                      'lift flex flex-col gap-1.5 rounded-[14px] bg-cream p-[18px] ' +
                      (item.tag ? 'border-2 border-wine' : 'border border-sand-light')
                    }
                  >
                    {item.tag && (
                      <span className="text-xs font-bold tracking-[0.5px] text-wine">{item.tag}</span>
                    )}
                    <strong className="text-base">{item.title}</strong>
                    <span className="text-sm leading-normal text-text">{item.text}</span>
                  </div>
                ))}
              </div>
            )
          case 'note':
            return (
              <div
                key={key}
                className="flex items-start gap-3.5 rounded-[14px] border border-note-border bg-note px-5 py-[18px]"
              >
                <InfoIcon />
                <div className="flex flex-col gap-1">
                  <strong className="text-[15px]">{block.title}</strong>
                  <span className="text-[15px] leading-relaxed text-text">{block.text}</span>
                </div>
              </div>
            )
          case 'best':
            return (
              <div key={key} className="flex flex-col gap-2">
                <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
                  {block.items.map(([label, model]) => (
                    <div
                      key={label}
                      className="lift flex flex-col gap-1 rounded-[14px] border border-sand-light bg-cream p-4"
                    >
                      <span className="text-[13px] text-text-muted">{label}</span>
                      <strong className="text-[17px]">{model}</strong>
                    </div>
                  ))}
                </div>
                {block.foot !== false && (
                  <p className="m-0 text-[13px] text-text-muted">
                    {t('docs.best_foot', { version: matrixVersion ?? '—' })}
                  </p>
                )}
              </div>
            )
          case 'code':
            return (
              <pre
                key={key}
                tabIndex={0}
                className="m-0 overflow-x-auto rounded-[14px] bg-code px-5 py-[18px] font-mono text-sm leading-[1.7] whitespace-pre text-blush"
              >
                {block.text}
              </pre>
            )
          default:
            return null
        }
      })}
    </>
  )
}
