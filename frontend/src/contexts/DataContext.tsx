// DataContext : les données métier vues par l'utilisateur, toutes lues ou calculées par le serveur.
// Le front-end n'applique aucune règle de la matrice : il envoie le profil et affiche la réponse.
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { http } from '../api/httpClient'
import type {
  Analysis,
  AnalysisPage,
  Catalog,
  Feedback,
  FeedbackResponse,
  LaunchRequest,
  ReportSection,
} from '../api/types'

export interface DataContextValue {
  /** Catalogue de la langue courante (null tant qu'il n'est pas chargé). */
  catalog: Catalog | null
  loadCatalog: () => Promise<Catalog>
  launchMatrix: (request: LaunchRequest) => Promise<Analysis>
  loadAnalysis: (id: string, options?: { force?: boolean }) => Promise<Analysis>
  /** Analyses déjà lues, par identifiant. */
  analyses: Record<string, Analysis>
  listAnalyses: (page: number, pageSize: number) => Promise<AnalysisPage>
  downloadReport: (id: string, sections: ReportSection[]) => Promise<void>
  sendFeedback: (id: string, feedback: Feedback) => Promise<FeedbackResponse>
  sendDocFeedback: (slug: string, helpful: boolean, level: 'general' | 'technical') => Promise<void>
}

const DataContext = createContext<DataContextValue | null>(null)

/** Fait télécharger un fichier reçu de l'API, sans l'ouvrir dans un nouvel onglet. */
function saveFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? 'en'

  const [catalogs, setCatalogs] = useState<Record<string, Catalog>>({})
  const [analyses, setAnalyses] = useState<Record<string, Analysis>>({})
  // Copies lues par les fonctions : elles restent ainsi stables (même identité) quand les données arrivent,
  // et une page qui en dépend ne se recharge pas pour rien.
  const catalogsRef = useRef(catalogs)
  const analysesRef = useRef(analyses)
  const languageRef = useRef(language)
  useLayoutEffect(() => {
    catalogsRef.current = catalogs
    analysesRef.current = analyses
    languageRef.current = language
  }, [catalogs, analyses, language])
  // Requêtes en cours, pour ne pas demander deux fois la même chose en parallèle.
  const pending = useRef(new Map<string, Promise<unknown>>())

  const once = useCallback(<T,>(key: string, run: () => Promise<T>): Promise<T> => {
    const existing = pending.current.get(key) as Promise<T> | undefined
    if (existing) return existing
    const promise = run().finally(() => pending.current.delete(key))
    pending.current.set(key, promise)
    return promise
  }, [])

  const loadCatalog = useCallback(() => {
    const lang = languageRef.current
    const cached = catalogsRef.current[lang]
    if (cached) return Promise.resolve(cached)
    // Les libellés du catalogue suivent la langue : un catalogue par langue.
    return once(`catalog:${lang}`, async () => {
      const catalog = await http.get<Catalog>('/catalog')
      catalogsRef.current = { ...catalogsRef.current, [lang]: catalog }
      setCatalogs((all) => ({ ...all, [lang]: catalog }))
      return catalog
    })
  }, [once])

  const loadAnalysis = useCallback(
    (id: string, options?: { force?: boolean }) => {
      const cached = analysesRef.current[id]
      if (cached && cached.data_characteristics && !options?.force) return Promise.resolve(cached)
      return once(`analysis:${id}`, async () => {
        const analysis = await http.get<Analysis>(`/analyses/${encodeURIComponent(id)}`, { auth: true })
        setAnalyses((all) => ({ ...all, [id]: analysis }))
        return analysis
      })
    },
    [once],
  )

  const launchMatrix = useCallback(async (request: LaunchRequest) => {
    const created = await http.post<Analysis>('/analyses', request, { auth: true })
    // La réponse ne répète pas le profil : on garde celui envoyé, pour l'afficher sans recharger.
    const analysis: Analysis = {
      ...created,
      data_characteristics: request.data_characteristics,
      task_characteristics: request.task_characteristics,
      models: request.models,
      feedback: null,
      source_analysis_id: request.source_analysis_id ?? null,
    }
    setAnalyses((all) => ({ ...all, [analysis.analysis_id]: analysis }))
    return analysis
  }, [])

  const listAnalyses = useCallback(
    (page: number, pageSize: number) =>
      http.get<AnalysisPage>('/analyses', { auth: true, query: { page, page_size: pageSize } }),
    [],
  )

  const downloadReport = useCallback(async (id: string, sections: ReportSection[]) => {
    const blob = await http.post<Blob>(
      `/analyses/${encodeURIComponent(id)}/report`,
      { sections, language: languageRef.current },
      { auth: true, expect: 'blob' },
    )
    saveFile(blob, `ts-report-${id.slice(0, 8)}.pdf`)
  }, [])

  const sendFeedback = useCallback(async (id: string, feedback: Feedback) => {
    const response = await http.patch<FeedbackResponse>(
      `/analyses/${encodeURIComponent(id)}/feedback`,
      feedback,
      {
        auth: true,
      },
    )
    setAnalyses((all) =>
      all[id] ? { ...all, [id]: { ...all[id], feedback: { ...feedback, ...response } } } : all,
    )
    return response
  }, [])

  const sendDocFeedback = useCallback(
    async (slug: string, helpful: boolean, level: 'general' | 'technical') => {
      await http.post(`/docs/${encodeURIComponent(slug)}/feedback`, { helpful, level }, { expect: 'none' })
    },
    [],
  )

  const value = useMemo<DataContextValue>(
    () => ({
      catalog: catalogs[language] ?? null,
      loadCatalog,
      launchMatrix,
      loadAnalysis,
      analyses,
      listAnalyses,
      downloadReport,
      sendFeedback,
      sendDocFeedback,
    }),
    [
      catalogs,
      language,
      loadCatalog,
      launchMatrix,
      loadAnalysis,
      analyses,
      listAnalyses,
      downloadReport,
      sendFeedback,
      sendDocFeedback,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- le hook va avec son contexte
export function useData(): DataContextValue {
  const value = useContext(DataContext)
  if (!value) throw new Error('useData doit être utilisé dans <DataProvider>')
  return value
}
