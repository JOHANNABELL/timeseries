// Routes de l'API simulée, conformes au « Contrat d'API (JSON) – TS ». DÉVELOPPEMENT ET TESTS UNIQUEMENT.
// Le cookie httpOnly de renouvellement est imité par une session gardée dans la base simulée.
import { delay, http, HttpResponse } from 'msw'
import type { Feedback, LaunchRequest } from '../api/types'
import { catalog, db, isKnownModel, isKnownVariant } from './db'

const API = `${import.meta.env.VITE_API_URL ?? '/api/v1'}`
// Petit délai pour voir les états de chargement en développement ; aucun en test.
const LATENCY = import.meta.env.MODE === 'test' ? 0 : 250

const fail = (status: number, code: string, message: string, fields: Record<string, string> = {}) =>
  HttpResponse.json({ error: { code, message, fields } }, { status })

const lang = (request: Request): 'en' | 'fr' =>
  request.headers.get('Accept-Language') === 'fr' ? 'fr' : 'en'

function currentUser(request: Request): string | undefined {
  const header = request.headers.get('Authorization') ?? ''
  return db.userForToken(header.replace(/^Bearer /, '') || undefined)
}

const unauthenticated = () => fail(401, 'UNAUTHENTICATED', 'Your session has expired.')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function json<T>(request: Request): Promise<Partial<T>> {
  try {
    return (await request.json()) as Partial<T>
  } catch {
    return {}
  }
}

export const handlers = [
  http.all(`${API}/*`, async () => {
    await delay(LATENCY)
  }),

  // ---- Compte ----
  http.post(`${API}/auth/signup`, async ({ request }) => {
    const body = await json<{
      email: string
      password: string
      password_confirmation: string
      consent: boolean
    }>(request)
    const fields: Record<string, string> = {}
    if (!body.email || !EMAIL.test(body.email)) fields.email = 'email_invalid'
    if (!body.password || body.password.length < 12) fields.password = 'password_too_short'
    if (body.password !== body.password_confirmation) fields.password_confirmation = 'passwords_differ'
    if (!body.consent) fields.consent = 'consent_required'
    if (Object.keys(fields).length) return fail(422, 'VALIDATION_ERROR', 'Some fields are not valid.', fields)
    if (db.findUser(body.email!)) return fail(409, 'EMAIL_TAKEN', 'An account already uses this email.')
    const user = db.addUser(body.email!, body.password!, lang(request))
    db.mailToken(user.email, 'confirm')
    return HttpResponse.json(
      { user_id: user.user_id, email: user.email, email_confirmed: false },
      { status: 201 },
    )
  }),

  http.post(`${API}/auth/confirm-email`, async ({ request }) => {
    const { token } = await json<{ token: string }>(request)
    const email = token ? db.useToken(token, 'confirm') : null
    const user = email ? db.findUser(email) : undefined
    if (!user) return fail(400, 'TOKEN_INVALID', 'This link is not valid or has already been used.')
    db.confirm(user.user_id)
    return HttpResponse.json({ email_confirmed: true })
  }),

  http.post(`${API}/auth/resend-confirmation`, async ({ request }) => {
    const { email } = await json<{ email: string }>(request)
    const user = email ? db.findUser(email) : undefined
    if (user && !user.confirmed) db.mailToken(user.email, 'confirm')
    return new HttpResponse(null, { status: 202 })
  }),

  http.post(`${API}/auth/signin`, async ({ request }) => {
    const { email, password } = await json<{ email: string; password: string }>(request)
    const user = email ? db.findUser(email) : undefined
    if (!user || user.password !== password)
      return fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
    if (!user.confirmed)
      return fail(403, 'EMAIL_NOT_CONFIRMED', 'Please confirm your email before signing in.')
    const access_token = db.openSession(user.user_id)
    return HttpResponse.json({
      access_token,
      token_type: 'bearer',
      expires_in: 1800,
      user: db.publicUser(user),
    })
  }),

  http.post(`${API}/auth/refresh`, () => {
    const userId = db.session()
    if (!userId || !db.userById(userId)) return unauthenticated()
    return HttpResponse.json({
      access_token: db.issueAccessToken(userId),
      token_type: 'bearer',
      expires_in: 1800,
    })
  }),

  http.post(`${API}/auth/signout`, () => {
    db.closeSession()
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/auth/forgot-password`, async ({ request }) => {
    const { email } = await json<{ email: string }>(request)
    if (email && db.findUser(email)) db.mailToken(email, 'reset')
    return new HttpResponse(null, { status: 202 })
  }),

  http.post(`${API}/auth/reset-password`, async ({ request }) => {
    const body = await json<{ token: string; password: string; password_confirmation: string }>(request)
    const fields: Record<string, string> = {}
    if (!body.password || body.password.length < 12) fields.password = 'password_too_short'
    if (body.password !== body.password_confirmation) fields.password_confirmation = 'passwords_differ'
    if (Object.keys(fields).length) return fail(422, 'VALIDATION_ERROR', 'Some fields are not valid.', fields)
    const email = body.token ? db.useToken(body.token, 'reset') : null
    const user = email ? db.findUser(email) : undefined
    if (!user) return fail(400, 'TOKEN_INVALID', 'This link is not valid or has already been used.')
    db.setPassword(user.user_id, body.password!)
    db.closeSession()
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(`${API}/users/me`, ({ request }) => {
    const id = currentUser(request)
    const user = id ? db.userById(id) : undefined
    return user ? HttpResponse.json(db.publicUser(user)) : unauthenticated()
  }),

  http.delete(`${API}/users/me`, async ({ request }) => {
    const id = currentUser(request)
    const user = id ? db.userById(id) : undefined
    if (!user) return unauthenticated()
    const { password } = await json<{ password: string }>(request)
    if (password !== user.password) return fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
    db.deleteUser(user.user_id)
    return new HttpResponse(null, { status: 204 })
  }),

  // ---- Catalogue et analyses ----
  http.get(`${API}/catalog`, ({ request }) => HttpResponse.json(catalog(lang(request)))),

  http.post(`${API}/analyses`, async ({ request }) => {
    const owner = currentUser(request)
    if (!owner) return unauthenticated()
    const body = (await json<LaunchRequest>(request)) as LaunchRequest
    const fields: Record<string, string> = {}
    for (const [key, value] of Object.entries({
      ...body.data_characteristics,
      ...body.task_characteristics,
    })) {
      if (!isKnownVariant(key, value)) fields[key] = 'unknown_variant'
    }
    if (body.data_characteristics?.dimensionality === 'unknown') fields.dimensionality = 'unknown_variant'
    const models = Object.entries(body.models ?? {})
    if (models.some(([key]) => !isKnownModel(key))) fields.models = 'unknown_model'
    if (!models.some(([, on]) => on)) fields.models = 'no_model_selected'
    if (Object.keys(fields).length) return fail(422, 'VALIDATION_ERROR', 'Some fields are not valid.', fields)
    if (body.task_characteristics?.forecast_type === 'probabilistic') {
      return fail(422, 'FORECAST_TYPE_NOT_COVERED', 'Probabilistic forecasting is not covered in phase 1.')
    }
    if (body.source_analysis_id && !db.analysisFor(owner, body.source_analysis_id)) {
      return fail(404, 'ANALYSIS_NOT_FOUND', 'This analysis does not exist.')
    }
    const { owner: _owner, ...analysis } = db.createAnalysis(owner, body, lang(request))
    void _owner
    return HttpResponse.json(
      {
        analysis_id: analysis.analysis_id,
        created_at: analysis.created_at,
        matrix_version: analysis.matrix_version,
        recommendations: analysis.recommendations,
        extensions: analysis.extensions,
        excluded: analysis.excluded,
        family_notes: analysis.family_notes,
        warnings: analysis.warnings,
      },
      { status: 201 },
    )
  }),

  http.get(`${API}/analyses`, ({ request }) => {
    const owner = currentUser(request)
    if (!owner) return unauthenticated()
    const url = new URL(request.url)
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1))
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('page_size') ?? 20)))
    const all = db.analysesOf(owner)
    return HttpResponse.json({
      items: all.slice((page - 1) * pageSize, page * pageSize),
      page,
      page_size: pageSize,
      total: all.length,
    })
  }),

  http.get(`${API}/analyses/:id`, ({ request, params }) => {
    const owner = currentUser(request)
    if (!owner) return unauthenticated()
    const found = db.analysisFor(owner, String(params.id))
    if (!found) return fail(404, 'ANALYSIS_NOT_FOUND', 'This analysis does not exist.')
    const { owner: _owner, ...analysis } = found
    void _owner
    return HttpResponse.json(analysis)
  }),

  http.post(`${API}/analyses/:id/report`, async ({ request, params }) => {
    const owner = currentUser(request)
    if (!owner) return unauthenticated()
    if (!db.analysisFor(owner, String(params.id)))
      return fail(404, 'ANALYSIS_NOT_FOUND', 'This analysis does not exist.')
    const { sections } = await json<{ sections: string[] }>(request)
    if (!sections?.length)
      return fail(422, 'VALIDATION_ERROR', 'Some fields are not valid.', { sections: 'required' })
    // Un PDF minimal d'une page, à la place du vrai rapport.
    const pdf = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF`
    return new HttpResponse(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="ts-report-${String(params.id).slice(0, 8)}.pdf"`,
      },
    })
  }),

  http.patch(`${API}/analyses/:id/feedback`, async ({ request, params }) => {
    const owner = currentUser(request)
    if (!owner) return unauthenticated()
    const body = await json<Feedback>(request)
    const saved = db.setFeedback(owner, String(params.id), body as Feedback)
    if (!saved) return fail(404, 'ANALYSIS_NOT_FOUND', 'This analysis does not exist.')
    return HttpResponse.json({
      analysis_id: String(params.id),
      useful: saved.useful,
      chosen_model: saved.chosen_model,
      updated_at: new Date().toISOString(),
    })
  }),

  // ---- Documentation ----
  http.post(`${API}/docs/:slug/feedback`, () => new HttpResponse(null, { status: 204 })),
]
