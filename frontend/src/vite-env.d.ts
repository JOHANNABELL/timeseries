/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Adresse de l'API, par défaut /api/v1 (même origine, derrière nginx). */
  readonly VITE_API_URL?: string
  /** "true" : l'API simulée (MSW) répond à la place du back-end. Développement uniquement. */
  readonly VITE_API_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
