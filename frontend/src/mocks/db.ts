// Base en mémoire de l'API simulée. DÉVELOPPEMENT ET TESTS UNIQUEMENT.
// Le catalogue reprend la STRUCTURE de la matrice version 10 (groupes, codes, libellés : catalogue.json).
// Les résultats d'analyse sont FABRIQUÉS pour faire tourner l'interface : ce ne sont pas les notes de la matrice
// et les scores ne veulent rien dire. Seul le serveur calcule les vrais S_cap et S_int.
import type {
  Analysis,
  AnalysisResult,
  AnalysisSummary,
  Catalog,
  Feedback,
  LaunchRequest,
  Place,
  User,
} from '../api/types'
import catalogue from './catalogue.json'

export const DEMO_EMAIL = 'demo@ts.local'
export const DEMO_PASSWORD = 'demo-password-123'

const CATALOG = catalogue as Catalog
const VERSION = CATALOG.matrix_version
const GROUPS = [...CATALOG.data_characteristics, ...CATALOG.task_characteristics]
const FAMILY = Object.fromEntries(CATALOG.models.map((m) => [m.key, m.family]))
const MODELS = CATALOG.models.map((m) => m.key)
const FAKE_EMPREINTE = '0'.repeat(64)

export function catalog(): Catalog {
  return CATALOG
}

/** Petit hachage stable, pour que le même profil donne toujours le même faux résultat. */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Faux score dans {0 ; 0,25 ; … ; 1}, ou null si aucun groupe de ce rôle n'est connu. */
function fakeScore(seed: string, known: boolean): number | null {
  return known ? (hash(seed) % 5) / 4 : null
}

function fakePlaces(profile: Record<string, string>, models: string[], excluded: Set<string>): Place[] {
  const seed = JSON.stringify(profile)
  const roles = new Set(GROUPS.filter((g) => profile[g.key]).map((g) => g.role))
  const places: Place[] = models
    .filter((m) => !excluded.has(m))
    .map((m) => ({
      rang: 1,
      modeles: [m],
      famille: FAMILY[m],
      s_cap: fakeScore(`${seed}cap${m}`, roles.has('capital')),
      s_int: fakeScore(`${seed}int${m}`, roles.has('intermediaire')),
      exclu: false,
    }))
  places.sort(
    (a, b) =>
      (b.s_cap ?? -1) - (a.s_cap ?? -1) ||
      (b.s_int ?? -1) - (a.s_int ?? -1) ||
      a.modeles[0].localeCompare(b.modeles[0]),
  )
  places.forEach((place, i) => {
    const previous = places[i - 1]
    place.rang =
      previous && previous.s_cap === place.s_cap && previous.s_int === place.s_int ? previous.rang : i + 1
  })
  const last = places.length + 1
  return [
    ...places,
    ...models
      .filter((m) => excluded.has(m))
      .map((m) => ({ rang: last, modeles: [m], famille: FAMILY[m], s_cap: null, s_int: null, exclu: true })),
  ]
}

function fakeResult(request: LaunchRequest): AnalysisResult {
  const profile = { ...request.data_characteristics, ...request.task_characteristics }
  // Exemple d'exclusion, pour voir l'affichage : modèles statistiques sur une dynamique non linéaire.
  const excluded = new Set(profile.DYN === 'DYN_NLIN' ? ['ETS', 'ARIMA'] : [])
  const chosen = MODELS.filter((m) => request.models[m])
  const free = fakePlaces(profile, MODELS, excluded).filter((p) => !p.exclu)
  const missing = GROUPS.filter((g) => !profile[g.key]).map((g) => g.key)
  return {
    version_matrice: { numero: VERSION.number, empreinte: FAKE_EMPREINTE },
    profil_connu: profile,
    groupes_utilises: GROUPS.filter((g) => profile[g.key] && g.role !== 'filtre').map((g) => g.key),
    groupes_manquants: missing,
    classement: free,
    classement_restreint: fakePlaces(profile, chosen, excluded),
    famille_recommandee: free.find((p) => p.s_cap !== null && p.famille !== 'Référence')?.famille ?? null,
    exclus: [...excluded].map((m) => ({
      modele: m,
      variante: 'DYN_NLIN',
      type: 'exclusion' as const,
      note_fixee: 0,
      raison_fr: "Exemple d'exclusion de l'API simulée.",
      raison_en: 'Example exclusion from the simulated API.',
    })),
    scenarios: GROUPS.filter((g) => !profile[g.key] && g.role !== 'filtre').map((g) => ({
      groupe: g.key,
      si: Object.fromEntries(
        g.variants.map((v) => [
          v.code,
          fakePlaces({ ...profile, [g.key]: v.code }, MODELS, excluded)
            .filter((p) => !p.exclu)
            .map((p) => p.modeles),
        ]),
      ),
    })),
    avertissements: [],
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

// Version 2 : nouveau format des analyses (les anciennes données du navigateur sont ignorées).
const STORAGE_KEY = 'ts_mock_db_v2'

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
      { DYN: 'DYN_LIN', BRUIT: 'BRUIT_FAIBLE', HIST: 'HIST_MOYEN', SAIS: 'SAIS_ABS', TEND_I: 'TEND_FORTE' },
      { DIM: 'DIM_UNI', H: 'H_COURT' },
      { useful: true, chosen_model: null },
    ],
    [
      { DYN: 'DYN_NLIN', BRUIT: 'BRUIT_FORT', HIST: 'HIST_LONG', SAIS: 'SAIS_MULT', CAL: 'CAL_PRES' },
      { DIM: 'DIM_PANEL', H: 'H_LONG' },
      null,
    ],
    [
      { DYN: 'DYN_NLIN', BRUIT: 'BRUIT_MOD', HIST: 'HIST_MOYEN', SAIS: 'SAIS_SIMPLE' },
      { DIM: 'DIM_MULTI', H: 'H_MOYEN' },
      { useful: false, chosen_model: null },
    ],
  ]
  const all = Object.fromEntries(MODELS.map((m) => [m, true]))
  const analyses = profiles.map(([data, task, feedback], i) => {
    const request: LaunchRequest = { data_characteristics: data, task_characteristics: task, models: all }
    const result = fakeResult(request)
    if (feedback) feedback.chosen_model = result.classement[0]?.modeles[0] ?? null
    return {
      analysis_id: `c41d7a20-1f0e-4c8b-9a77-2b6f0e9d1a5${i}`,
      created_at: new Date(Date.UTC(2026, 11, 12 - i * 3, 8, 41)).toISOString(),
      matrix_version: VERSION,
      language: 'en' as const,
      data_characteristics: data,
      task_characteristics: task,
      models: all,
      result,
      feedback: feedback && {
        useful: feedback.useful ?? null,
        chosen_model: feedback.chosen_model ?? null,
        chosen_model_other: null,
      },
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
      analysis_id: uuid(),
      created_at: new Date().toISOString(),
      matrix_version: VERSION,
      language,
      data_characteristics: request.data_characteristics ?? {},
      task_characteristics: request.task_characteristics ?? {},
      models: request.models,
      result: fakeResult(request),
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
        first_place: a.result.classement[0]?.modeles ?? [],
        profile_summary: [...Object.values(a.data_characteristics), ...Object.values(a.task_characteristics)],
        feedback: a.feedback ?? null,
        source_analysis_id: a.source_analysis_id ?? null,
      }))
  },
  setFeedback(owner: string, id: string, feedback: Feedback) {
    const analysis = db.analysisFor(owner, id)
    if (!analysis) return null
    analysis.feedback = {
      useful: feedback.useful ?? null,
      chosen_model: feedback.chosen_model ?? null,
      chosen_model_other: feedback.chosen_model_other ?? null,
    }
    save()
    return analysis.feedback
  },
}

/** Groupe connu de cette nature (« donnees » ou « tache ») et variante de ce groupe. */
export function checkProfile(
  profile: Record<string, string> | undefined,
  side: 'data_characteristics' | 'task_characteristics',
): Record<string, string> {
  const list = side === 'data_characteristics' ? CATALOG.data_characteristics : CATALOG.task_characteristics
  const fields: Record<string, string> = {}
  for (const [key, value] of Object.entries(profile ?? {})) {
    const group = list.find((g) => g.key === key)
    if (!group) fields[`${side}.${key}`] = 'unknown_characteristic'
    else if (!group.variants.some((v) => v.code === value)) fields[`${side}.${key}`] = 'unknown_variant'
  }
  return fields
}
export const allModels = (): string[] => MODELS
