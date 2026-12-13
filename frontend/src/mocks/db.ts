// Base en mémoire de l'API simulée. DÉVELOPPEMENT ET TESTS UNIQUEMENT.
// Les résultats d'analyse sont FABRIQUÉS pour faire tourner l'interface : ce n'est pas la matrice.
import type {
  Analysis,
  AnalysisSummary,
  Catalog,
  Family,
  Feedback,
  LaunchRequest,
  Recommendation,
  User,
} from '../api/types'

export const DEMO_EMAIL = 'demo@ts.local'
export const DEMO_PASSWORD = 'demo-password-123'

const VERSION = { id: '00000000-mock-version-0000-000000000010', number: 10 }

const FAMILY: Record<string, Family> = {
  ETS: 'statistical',
  SARIMA: 'statistical',
  XGBoost: 'machine_learning',
  LightGBM: 'machine_learning',
  LSTM: 'deep_learning',
  TCN: 'deep_learning',
  Transformer: 'deep_learning',
  PatchTST: 'deep_learning',
}

const LABELS: Record<string, Record<string, string>> = {
  en: {
    history_length: 'History length',
    trend_strength: 'Trend strength',
    trend_nature: 'Trend nature',
    seasonality: 'Seasonality',
    linearity: 'Linearity',
    noise: 'Noise',
    dimensionality: 'Dimensionality',
    calendar_effects: 'Calendar effects',
    horizon: 'Horizon',
    forecast_type: 'Forecast type',
  },
  fr: {
    history_length: "Longueur de l'historique",
    trend_strength: 'Force de la tendance',
    trend_nature: 'Nature de la tendance',
    seasonality: 'Saisonnalité',
    linearity: 'Linéarité',
    noise: 'Bruit',
    dimensionality: 'Dimensionnalité',
    calendar_effects: 'Effets calendaires',
    horizon: 'Horizon',
    forecast_type: 'Type de prévision',
  },
}

const DATA_VARIANTS: Array<[string, string[]]> = [
  ['history_length', ['unknown', 'short', 'medium', 'long']],
  ['trend_strength', ['unknown', 'weak', 'strong']],
  ['trend_nature', ['unknown', 'deterministic', 'stochastic']],
  ['seasonality', ['unknown', 'none', 'single', 'multiple']],
  ['linearity', ['unknown', 'linear', 'nonlinear']],
  ['noise', ['unknown', 'low', 'moderate', 'high']],
  ['dimensionality', ['univariate', 'covariates', 'multivariate', 'panel']],
]
const TASK_VARIANTS: Array<[string, string[]]> = [
  ['calendar_effects', ['absent', 'present']],
  ['horizon', ['short', 'medium', 'long']],
  ['forecast_type', ['point', 'probabilistic']],
]

export function catalog(language: string): Catalog {
  const labels = LABELS[language] ?? LABELS.en
  return {
    matrix_version: VERSION,
    data_characteristics: DATA_VARIANTS.map(([key, variants]) => ({ key, label: labels[key], variants })),
    task_characteristics: TASK_VARIANTS.map(([key, variants]) => ({
      key,
      label: labels[key],
      variants,
      ...(key === 'forecast_type' ? { not_covered: ['probabilistic'] } : {}),
    })),
    models: Object.entries(FAMILY).map(([key, family]) => ({ key, family })),
  }
}

// Textes d'exemple renvoyés comme le ferait le serveur, dans la langue demandée.
const COST: Record<string, Recommendation['cost']> = {
  ETS: { compute: 'low', parameters: 'few', hardware: 'cpu', implementation: 'easy' },
  SARIMA: { compute: 'low', parameters: 'few', hardware: 'cpu', implementation: 'moderate' },
  XGBoost: { compute: 'moderate', parameters: 'moderate', hardware: 'cpu', implementation: 'moderate' },
  LightGBM: { compute: 'moderate', parameters: 'moderate', hardware: 'cpu', implementation: 'moderate' },
  LSTM: { compute: 'high', parameters: 'many', hardware: 'gpu', implementation: 'hard' },
  TCN: { compute: 'high', parameters: 'many', hardware: 'gpu', implementation: 'hard' },
  Transformer: { compute: 'high', parameters: 'many', hardware: 'gpu', implementation: 'hard' },
  PatchTST: { compute: 'high', parameters: 'many', hardware: 'gpu', implementation: 'hard' },
}
const MOCK_POINT = {
  en: { strength: 'Example text from the simulated API.', watch: 'Replace with the server answer.' },
  fr: { strength: "Texte d'exemple de l'API simulée.", watch: 'Remplacé par la réponse du serveur.' },
}
const MOCK_FAMILY_NOTE = {
  en: 'Example family note from the simulated API. The real text comes from the server.',
  fr: "Note de famille d'exemple de l'API simulée. Le vrai texte vient du serveur.",
}
const MOCK_EXCLUSION = {
  en: 'Example exclusion from the simulated API',
  fr: "Exclusion d'exemple de l'API simulée",
}

/** Petit hachage stable, pour que le même profil donne toujours le même faux résultat. */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

function fakeResult(
  request: LaunchRequest,
  language: 'en' | 'fr',
): Omit<Analysis, 'analysis_id' | 'created_at'> {
  const profile = { ...request.data_characteristics, ...request.task_characteristics }
  const seed = JSON.stringify(profile)
  const chosen = Object.keys(request.models).filter((m) => request.models[m] && FAMILY[m])
  // Exemple d'exclusion, pour voir l'affichage : un modèle statistique sur une série non linéaire.
  const excludedModels =
    profile.linearity === 'nonlinear' ? chosen.filter((m) => FAMILY[m] === 'statistical') : []
  const ranked = chosen
    .filter((m) => !excludedModels.includes(m))
    .sort((a, b) => hash(seed + a) - hash(seed + b))
  const matched = Object.entries(profile)
    .filter(([, v]) => v !== 'unknown')
    .slice(0, 4)
    .map(([k, v]) => `${k}.${v}`)
  const levels = ['local_best_practice', 'good_practice', 'good_practice', 'good_idea'] as const
  const recommendations: Recommendation[] = ranked.slice(0, 3).map((model, i) => ({
    rank: i + 1,
    model,
    family: FAMILY[model],
    score: Math.round((0.74 - i * 0.07) * 100) / 100,
    evidence: { W: Math.round((11.5 - i * 4) * 10) / 10, level: levels[i] },
    interpretation: {
      matched_variants: matched,
      studies_count: 12 - i * 3,
      outperformed: ranked.slice(3, 5),
    },
    cost: COST[model],
    points_to_know: { strengths: [MOCK_POINT[language].strength], watch_out: [MOCK_POINT[language].watch] },
  }))
  const families = [...new Set(recommendations.map((r) => r.family))]
  return {
    matrix_version: VERSION,
    recommendations,
    extensions: ranked.slice(3, 5).map((model, i) => ({
      model,
      score: Math.round((0.52 - i * 0.04) * 100) / 100,
      evidence: { W: 3.1, level: 'good_practice' },
    })),
    excluded: excludedModels.map((model) => ({
      model,
      rule: 'linearity.nonlinear',
      reason: MOCK_EXCLUSION[language],
    })),
    family_notes: families.slice(0, 1).map((family) => ({ family, text: MOCK_FAMILY_NOTE[language] })),
    warnings: [],
  }
}

interface StoredUser extends User {
  password: string
  confirmed: boolean
}

interface State {
  users: StoredUser[]
  analyses: Array<Analysis & { owner: string }>
  /** Session ouverte : ce que porterait le cookie httpOnly de renouvellement. */
  session: string | null
  accessTokens: Record<string, string>
  /** Jetons envoyés « par email » : en simulation, ils sont écrits dans la console. */
  emailTokens: Record<string, { email: string; kind: 'confirm' | 'reset' }>
}

const STORAGE_KEY = 'ts_mock_db'

function seed(): State {
  const demo: StoredUser = {
    user_id: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
    email: DEMO_EMAIL,
    role: 'professional',
    language: 'en',
    created_at: '2026-12-01T08:30:00Z',
    password: DEMO_PASSWORD,
    confirmed: true,
  }
  const profiles: Array<[Record<string, string>, Record<string, string>, Feedback | null]> = [
    [
      {
        history_length: 'medium',
        trend_strength: 'strong',
        trend_nature: 'stochastic',
        seasonality: 'none',
        linearity: 'linear',
        noise: 'low',
        dimensionality: 'univariate',
      },
      { calendar_effects: 'absent', horizon: 'short', forecast_type: 'point' },
      { useful: true, chosen_model: null },
    ],
    [
      {
        history_length: 'long',
        trend_strength: 'weak',
        trend_nature: 'unknown',
        seasonality: 'multiple',
        linearity: 'nonlinear',
        noise: 'high',
        dimensionality: 'panel',
      },
      { calendar_effects: 'present', horizon: 'long', forecast_type: 'point' },
      null,
    ],
    [
      {
        history_length: 'medium',
        trend_strength: 'unknown',
        trend_nature: 'unknown',
        seasonality: 'single',
        linearity: 'nonlinear',
        noise: 'moderate',
        dimensionality: 'multivariate',
      },
      { calendar_effects: 'absent', horizon: 'medium', forecast_type: 'point' },
      { useful: false, chosen_model: null },
    ],
  ]
  const all = Object.fromEntries(Object.keys(FAMILY).map((m) => [m, true]))
  const analyses = profiles.map(([data, task, feedback], i) => {
    const request: LaunchRequest = { data_characteristics: data, task_characteristics: task, models: all }
    const result = fakeResult(request, 'en')
    if (feedback) feedback.chosen_model = result.recommendations[0]?.model ?? null
    return {
      ...result,
      analysis_id: `c41d7a20-1f0e-4c8b-9a77-2b6f0e9d1a5${i}`,
      created_at: new Date(Date.UTC(2026, 11, 12 - i * 3, 8, 41)).toISOString(),
      data_characteristics: data,
      task_characteristics: task,
      models: all,
      feedback,
      source_analysis_id: null,
      owner: demo.user_id,
    }
  })
  return { users: [demo], analyses, session: null, accessTokens: {}, emailTokens: {} }
}

function load(): State {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as State
  } catch {
    // Stockage indisponible : base neuve.
  }
  return seed()
}

let state: State = load()

function save(): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Sans stockage, la base vit seulement le temps de la page.
  }
}

const uuid = () => globalThis.crypto.randomUUID()

export const db = {
  reset(): void {
    state = seed()
    save()
  },
  findUser: (email: string) => state.users.find((u) => u.email.toLowerCase() === email.toLowerCase()),
  userById: (id: string) => state.users.find((u) => u.user_id === id),
  publicUser(user: StoredUser): User {
    return {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
      language: user.language,
      created_at: user.created_at,
    }
  },
  addUser(email: string, password: string, language: 'en' | 'fr'): StoredUser {
    const user: StoredUser = {
      user_id: uuid(),
      email,
      password,
      role: 'professional',
      language,
      created_at: new Date().toISOString(),
      confirmed: false,
    }
    state.users.push(user)
    save()
    return user
  },
  deleteUser(id: string): void {
    state.users = state.users.filter((u) => u.user_id !== id)
    state.analyses = state.analyses.map((a) => (a.owner === id ? { ...a, owner: '' } : a))
    state.session = null
    save()
  },
  setPassword(id: string, password: string): void {
    const user = db.userById(id)
    if (user) user.password = password
    save()
  },
  confirm(id: string): void {
    const user = db.userById(id)
    if (user) user.confirmed = true
    save()
  },
  /** Crée un jeton « envoyé par email » et l'écrit dans la console, comme le ferait l'email. */
  mailToken(email: string, kind: 'confirm' | 'reset'): string {
    const token = uuid()
    state.emailTokens[token] = { email, kind }
    save()
    const path = kind === 'confirm' ? '/confirm-email' : '/reset-password'
    console.info(`[API simulée] Email « ${kind} » pour ${email} : ${path}?token=${token}`)
    return token
  },
  useToken(token: string, kind: 'confirm' | 'reset'): string | null {
    const entry = state.emailTokens[token]
    if (!entry || entry.kind !== kind) return null
    delete state.emailTokens[token]
    save()
    return entry.email
  },
  openSession(userId: string): string {
    state.session = userId
    save()
    return db.issueAccessToken(userId)
  },
  session: () => state.session,
  closeSession(): void {
    state.session = null
    state.accessTokens = {}
    save()
  },
  issueAccessToken(userId: string): string {
    const token = `mock-access-${uuid()}`
    state.accessTokens[token] = userId
    save()
    return token
  },
  /** Fait expirer tous les jetons d'accès (pour tester le renouvellement). */
  expireAccessTokens(): void {
    state.accessTokens = {}
    save()
  },
  userForToken: (token: string | undefined) => (token ? state.accessTokens[token] : undefined),
  createAnalysis(owner: string, request: LaunchRequest, language: 'en' | 'fr'): Analysis & { owner: string } {
    const analysis = {
      ...fakeResult(request, language),
      analysis_id: uuid(),
      created_at: new Date().toISOString(),
      data_characteristics: request.data_characteristics,
      task_characteristics: request.task_characteristics,
      models: request.models,
      feedback: null,
      source_analysis_id: request.source_analysis_id ?? null,
      owner,
    }
    state.analyses.unshift(analysis)
    save()
    return analysis
  },
  analysisFor(owner: string, id: string) {
    return state.analyses.find((a) => a.analysis_id === id && a.owner === owner)
  },
  analysesOf(owner: string): AnalysisSummary[] {
    return state.analyses
      .filter((a) => a.owner === owner)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => ({
        analysis_id: a.analysis_id,
        created_at: a.created_at,
        matrix_version: a.matrix_version,
        first_model: a.recommendations[0]?.model ?? '—',
        profile_summary: ['history_length', 'linearity', 'noise', 'dimensionality', 'horizon'].map(
          (k) => `${k}.${a.data_characteristics?.[k] ?? a.task_characteristics?.[k]}`,
        ),
        feedback: a.feedback ?? null,
        source_analysis_id: a.source_analysis_id ?? null,
      }))
  },
  setFeedback(owner: string, id: string, feedback: Feedback) {
    const analysis = db.analysisFor(owner, id)
    if (!analysis) return null
    analysis.feedback = { ...(analysis.feedback ?? { useful: null, chosen_model: null }), ...feedback }
    save()
    return analysis.feedback
  },
}

export const isKnownVariant = (key: string, variant: string): boolean =>
  [...DATA_VARIANTS, ...TASK_VARIANTS].some(([k, vs]) => k === key && vs.includes(variant))
export const isKnownModel = (key: string): boolean => key in FAMILY
