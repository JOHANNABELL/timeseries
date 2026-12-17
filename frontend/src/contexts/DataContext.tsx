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
import { http } from '../api/httpClient'
import type {
  Analysis,
  AnalysisPage,
  Catalog,
  DocFeedback,
  Feedback,
  FeedbackResponse,
  LaunchRequest,
} from '../api/types'

export interface DataContextValue {
  /** Catalogue de la matrice en service (null tant qu'il n'est pas chargé). Il porte les libellés fr et en. */
  catalog: Catalog | null
  loadCatalog: () => Promise<Catalog>
  launchMatrix: (request: LaunchRequest) => Promise<Analysis>
  loadAnalysis: (id: string, options?: { force?: boolean }) => Promise<Analysis>
  /** Analyses déjà lues, par identifiant. */
  analyses: Record<string, Analysis>
  listAnalyses: (page: number, pageSize: number) => Promise<AnalysisPage>
  sendFeedback: (id: string, feedback: Feedback) => Promise<FeedbackResponse>
  sendDocFeedback: (feedback: DocFeedback) => Promise<void>
}

const DataContext = createContext<DataContextValue | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [analyses, setAnalyses] = useState<Record<string, Analysis>>({})
  // Copies lues par les fonctions : elles restent ainsi stables (même identité) quand les données arrivent,
  // et une page qui en dépend ne se recharge pas pour rien.
  const catalogRef = useRef(catalog)
  const analysesRef = useRef(analyses)
  useLayoutEffect(() => {
    catalogRef.current = catalog
    analysesRef.current = analyses
  }, [catalog, analyses])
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
    const cached = catalogRef.current
    if (cached) return Promise.resolve(cached)
    // Un seul catalogue : il contient les libellés dans les deux langues.
    return once('catalog', async () => {
      const loaded = await http.get<Catalog>('/catalog')
      catalogRef.current = loaded
      setCatalog(loaded)
      return loaded
    })
  }, [once])

  const loadAnalysis = useCallback(
    (id: string, options?: { force?: boolean }) => {
      const cached = analysesRef.current[id]
      if (cached && !options?.force) return Promise.resolve(cached)
      return once(`analysis:${id}`, async () => {
        const analysis = await http.get<Analysis>(`/analyses/${encodeURIComponent(id)}`, { auth: true })
        setAnalyses((all) => ({ ...all, [id]: analysis }))
        return analysis
      })
    },
    [once],
  )

  const launchMatrix = useCallback(async (request: LaunchRequest) => {
    // La réponse contient tout : profil envoyé, résultat calculé par le serveur, version de la matrice.
    const analysis = await http.post<Analysis>('/analyses', request, { auth: true })
    setAnalyses((all) => ({ ...all, [analysis.analysis_id]: analysis }))
    return analysis
  }, [])

  const listAnalyses = useCallback(
    (page: number, pageSize: number) =>
      http.get<AnalysisPage>('/analyses', { auth: true, query: { page, page_size: pageSize } }),
    [],
  )

  const sendFeedback = useCallback(async (id: string, feedback: Feedback) => {
    const response = await http.patch<FeedbackResponse>(
      `/analyses/${encodeURIComponent(id)}/feedback`,
      feedback,
      {
        auth: true,
      },
    )
    const saved = {
      useful: response.useful,
      chosen_model: response.chosen_model,
      chosen_model_other: response.chosen_model_other,
    }
    setAnalyses((all) => (all[id] ? { ...all, [id]: { ...all[id], feedback: saved } } : all))
    return response
  }, [])

  const sendDocFeedback = useCallback(async (feedback: DocFeedback) => {
    await http.post('/docs/feedback', feedback, { expect: 'none' })
  }, [])

  const value = useMemo<DataContextValue>(
    () => ({
      catalog,
      loadCatalog,
      launchMatrix,
      loadAnalysis,
      analyses,
      listAnalyses,
      sendFeedback,
      sendDocFeedback,
    }),
    [catalog, loadCatalog, launchMatrix, loadAnalysis, analyses, listAnalyses, sendFeedback, sendDocFeedback],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- le hook va avec son contexte
export function useData(): DataContextValue {
  const value = useContext(DataContext)
  if (!value) throw new Error('useData doit être utilisé dans <DataProvider>')
  return value
}
