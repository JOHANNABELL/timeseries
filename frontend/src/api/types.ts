// Types des JSON échangés avec l'API, recopiés du « Contrat d'API (JSON) – TS ».
// Ils décrivent des données ; aucune règle de la matrice n'est codée ici.
// À comparer avec la description OpenAPI du back-end quand elle existera.

export type Language = 'en' | 'fr'
export type Family = 'statistical' | 'machine_learning' | 'deep_learning'
export type EvidenceLevel = 'good_idea' | 'good_practice' | 'local_best_practice' | 'recognised_best_practice'

/** Clé de caractéristique → clé de variante, par ex. { noise: 'low' }. */
export type Profile = Record<string, string>
/** Clé de modèle → retenu ou non, par ex. { ETS: true }. */
export type ModelSelection = Record<string, boolean>

export interface MatrixVersion {
  id: string
  number: number
}

// ---- Compte ----

export interface User {
  user_id: string
  email: string
  role: string
  language: Language
  created_at?: string
}

export interface SignUpRequest {
  email: string
  password: string
  password_confirmation: string
  consent: boolean
  language: Language
}

export interface SignUpResponse {
  user_id: string
  email: string
  email_confirmed: boolean
}

export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
}

export interface SignInResponse extends TokenResponse {
  user: User
}

export interface ResetPasswordRequest {
  token: string
  password: string
  password_confirmation: string
}

// ---- Catalogue et analyses ----

export interface Characteristic {
  key: string
  label: string
  variants: string[]
  not_covered?: string[]
}

export interface Catalog {
  matrix_version: MatrixVersion
  data_characteristics: Characteristic[]
  task_characteristics: Characteristic[]
  models: Array<{ key: string; family: Family }>
}

export interface LaunchRequest {
  data_characteristics: Profile
  task_characteristics: Profile
  models: ModelSelection
  source_analysis_id?: string
}

export interface Evidence {
  W: number
  level: EvidenceLevel
}

export interface Recommendation {
  rank: number
  model: string
  family: Family
  score: number
  evidence: Evidence
  interpretation: {
    /** Clés « caractéristique.variante », par ex. "noise.low". */
    matched_variants: string[]
    studies_count: number
    outperformed: string[]
  }
  cost: {
    compute: string
    parameters: string
    hardware: string
    implementation: string
  }
  points_to_know: {
    strengths: string[]
    watch_out: string[]
  }
}

export interface Extension {
  model: string
  score: number
  evidence: Evidence
}

export interface Exclusion {
  model: string
  rule: string
  reason: string
}

export interface Feedback {
  useful: boolean | null
  chosen_model: string | null
  chosen_model_other?: string | null
}

/** Réponse de POST /analyses ; GET /analyses/{id} y ajoute le profil envoyé et l'avis. */
export interface Analysis {
  analysis_id: string
  created_at: string
  matrix_version: MatrixVersion
  recommendations: Recommendation[]
  extensions: Extension[]
  excluded: Exclusion[]
  family_notes: Array<{ family: Family; text: string }>
  warnings: string[]
  data_characteristics?: Profile
  task_characteristics?: Profile
  models?: ModelSelection
  feedback?: Feedback | null
  source_analysis_id?: string | null
}

export interface AnalysisSummary {
  analysis_id: string
  created_at: string
  matrix_version: MatrixVersion
  first_model: string
  profile_summary: string[]
  feedback: Feedback | null
  source_analysis_id: string | null
}

export interface AnalysisPage {
  items: AnalysisSummary[]
  page: number
  page_size: number
  total: number
}

export type ReportSection = 'profile' | 'top3' | 'interpretation' | 'cost' | 'points_to_know' | 'extensions'

export interface FeedbackResponse {
  analysis_id: string
  useful: boolean | null
  chosen_model: string | null
  updated_at: string
}

// ---- Erreurs ----

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    fields?: Record<string, string>
  }
}
