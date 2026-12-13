// AuthContext : qui est connecté, et toutes les actions de compte.
// Il ne fait qu'appeler l'API et garder la réponse ; toutes les vérifications réelles sont faites par le serveur.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  http,
  refreshAccessToken,
  setAccessToken,
  setRequestLanguage,
  setSessionLostHandler,
} from '../api/httpClient'
import type {
  Language,
  ResetPasswordRequest,
  SignInResponse,
  SignUpRequest,
  SignUpResponse,
  User,
} from '../api/types'

export type AuthStatus = 'checking' | 'signedIn' | 'signedOut'

export interface AuthContextValue {
  user: User | null
  status: AuthStatus
  signin: (email: string, password: string) => Promise<void>
  signup: (request: Omit<SignUpRequest, 'language'>) => Promise<SignUpResponse>
  confirmEmail: (token: string) => Promise<void>
  resendConfirmation: (email: string) => Promise<void>
  forgotPassword: (email: string) => Promise<void>
  resetPassword: (request: ResetPasswordRequest) => Promise<void>
  signout: () => Promise<void>
  /** `onDeleted` s'exécute après la suppression, avant l'oubli de la session (pour quitter une page protégée). */
  deleteAccount: (password: string, onDeleted?: () => void) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('checking')

  const language = (i18n.resolvedLanguage ?? 'en') as Language

  // Chaque requête porte la langue de l'interface (messages d'erreur, rapport PDF).
  useEffect(() => {
    setRequestLanguage(language)
  }, [language])

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setStatus('signedOut')
  }, [])

  useEffect(() => {
    setSessionLostHandler(clearSession)
  }, [clearSession])

  // Au chargement : si le cookie de renouvellement est encore valide, on retrouve la session.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const restored = await refreshAccessToken()
      if (cancelled) return
      if (!restored) return clearSession()
      try {
        const me = await http.get<User>('/users/me', { auth: true })
        if (!cancelled) {
          setUser(me)
          setStatus('signedIn')
        }
      } catch {
        if (!cancelled) clearSession()
      }
    })()
    return () => {
      cancelled = true
    }
  }, [clearSession])

  const signin = useCallback(async (email: string, password: string) => {
    const response = await http.post<SignInResponse>('/auth/signin', { email, password })
    setAccessToken(response.access_token)
    setUser(response.user)
    setStatus('signedIn')
  }, [])

  const signup = useCallback(
    (request: Omit<SignUpRequest, 'language'>) =>
      http.post<SignUpResponse>('/auth/signup', { ...request, language } satisfies SignUpRequest),
    [language],
  )

  const confirmEmail = useCallback(async (token: string) => {
    await http.post('/auth/confirm-email', { token })
  }, [])

  const resendConfirmation = useCallback(async (email: string) => {
    await http.post('/auth/resend-confirmation', { email }, { expect: 'none' })
  }, [])

  const forgotPassword = useCallback(async (email: string) => {
    await http.post('/auth/forgot-password', { email }, { expect: 'none' })
  }, [])

  const resetPassword = useCallback(async (request: ResetPasswordRequest) => {
    await http.post('/auth/reset-password', request, { expect: 'none' })
  }, [])

  const signout = useCallback(async () => {
    try {
      await http.post('/auth/signout', undefined, { auth: true, expect: 'none' })
    } finally {
      // Même si le serveur ne répond pas, on oublie la session de ce côté.
      clearSession()
    }
  }, [clearSession])

  const deleteAccount = useCallback(
    async (password: string, onDeleted?: () => void) => {
      await http.delete('/users/me', { password }, { auth: true, expect: 'none' })
      onDeleted?.()
      clearSession()
    },
    [clearSession],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      signin,
      signup,
      confirmEmail,
      resendConfirmation,
      forgotPassword,
      resetPassword,
      signout,
      deleteAccount,
    }),
    [
      user,
      status,
      signin,
      signup,
      confirmEmail,
      resendConfirmation,
      forgotPassword,
      resetPassword,
      signout,
      deleteAccount,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- le hook va avec son contexte
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return value
}
