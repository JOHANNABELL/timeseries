// Client HTTP unique de l'application. Seuls AuthContext et DataContext l'appellent.
// Rôle : adresse de l'API, JSON, langue, jeton d'accès, cookie de renouvellement, erreurs uniformes.
// Le jeton d'accès reste en mémoire (jamais dans localStorage) ; le jeton de renouvellement est un cookie httpOnly posé par le serveur.
import type { ApiErrorBody, TokenResponse } from './types'

export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? '/api/v1'

/** Erreur d'API : `code` est la clé à traduire dans errors.* (fichiers de textes). */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: Record<string, string>
  readonly retryAfter?: number

  constructor(
    status: number,
    code: string,
    message: string,
    fields: Record<string, string> = {},
    retryAfter?: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
    this.retryAfter = retryAfter
  }
}

/** Code d'erreur d'une exception quelconque, prêt pour t(`errors.${code}`). */
export function errorCode(error: unknown): string {
  return error instanceof ApiError ? error.code : 'INTERNAL_ERROR'
}

// ---- État partagé avec AuthContext ----

let accessToken: string | null = null
let language = 'en'
let onSessionLost: () => void = () => {}

export function setAccessToken(token: string | null): void {
  accessToken = token
}
export function setRequestLanguage(value: string): void {
  language = value
}
/** Appelé quand le renouvellement échoue : AuthContext repasse alors en « déconnecté ». */
export function setSessionLostHandler(handler: () => void): void {
  onSessionLost = handler
}

// ---- Requêtes ----

type ResponseKind = 'json' | 'blob' | 'none'

interface RequestOptions {
  body?: unknown
  /** Envoyer le jeton d'accès et, sur 401, tenter un renouvellement. */
  auth?: boolean
  expect?: ResponseKind
  query?: Record<string, string | number | undefined>
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${API_BASE_URL}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value))
  const text = params.toString()
  return text ? `${url}?${text}` : url
}

async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = Number(response.headers.get('Retry-After')) || undefined
  try {
    const body = (await response.json()) as Partial<ApiErrorBody>
    if (body.error?.code) {
      return new ApiError(
        response.status,
        body.error.code,
        body.error.message,
        body.error.fields ?? {},
        retryAfter,
      )
    }
  } catch {
    // Corps absent ou non JSON : on retombe sur une erreur générique ci-dessous.
  }
  return new ApiError(response.status, 'INTERNAL_ERROR', response.statusText, {}, retryAfter)
}

async function send(method: string, path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': language }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (options.auth && accessToken) headers.Authorization = `Bearer ${accessToken}`
  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'include', // envoie le cookie de renouvellement
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Network error')
  }
}

// Un seul renouvellement à la fois : des requêtes parallèles qui reçoivent 401 attendent le même.
let refreshing: Promise<boolean> | null = null

/** Demande un nouveau jeton d'accès avec le cookie. Renvoie false si la session est perdue. */
export function refreshAccessToken(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const response = await send('POST', '/auth/refresh', {})
      if (!response.ok) return false
      const tokens = (await response.json()) as TokenResponse
      accessToken = tokens.access_token
      return true
    } catch {
      return false
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(method, path, options)

  // Jeton expiré : un seul renouvellement, puis on rejoue la requête une seule fois.
  if (response.status === 401 && options.auth) {
    if (await refreshAccessToken()) {
      response = await send(method, path, options)
    }
    if (response.status === 401) {
      accessToken = null
      onSessionLost()
    }
  }

  if (!response.ok) throw await toApiError(response)

  const expect = options.expect ?? 'json'
  if (expect === 'none' || response.status === 204) return undefined as T
  if (expect === 'blob') return (await response.blob()) as T
  return (await response.json()) as T
}

export const http = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body'>) => request<T>('GET', path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, { ...options, body }),
  delete: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('DELETE', path, { ...options, body }),
}
