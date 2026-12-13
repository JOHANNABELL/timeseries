import { http as mock, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '../mocks/server'
import { ApiError, http, setAccessToken, setSessionLostHandler } from './httpClient'

const API = 'http://localhost/api/v1'

describe('httpClient', () => {
  it('renouvelle le jeton une seule fois sur 401, puis rejoue la requête avec le nouveau jeton', async () => {
    let refreshes = 0
    const seen: string[] = []
    server.use(
      mock.post(`${API}/auth/refresh`, () => {
        refreshes += 1
        return HttpResponse.json({ access_token: 'new-token', token_type: 'bearer', expires_in: 1800 })
      }),
      mock.get(`${API}/users/me`, ({ request }) => {
        const auth = request.headers.get('Authorization') ?? ''
        seen.push(auth)
        return auth === 'Bearer new-token'
          ? HttpResponse.json({ user_id: 'u', email: 'a@b.c', role: 'professional', language: 'en' })
          : HttpResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'expired' } }, { status: 401 })
      }),
    )
    setAccessToken('old-token')

    // Deux requêtes parallèles qui reçoivent 401 partagent le même renouvellement.
    const [a, b] = await Promise.all([
      http.get<{ email: string }>('/users/me', { auth: true }),
      http.get<{ email: string }>('/users/me', { auth: true }),
    ])

    expect(a.email).toBe('a@b.c')
    expect(b.email).toBe('a@b.c')
    expect(refreshes).toBe(1)
    expect(seen.filter((h) => h === 'Bearer old-token')).toHaveLength(2)
  })

  it('signale la session perdue si le renouvellement échoue', async () => {
    const lost = vi.fn()
    setSessionLostHandler(lost)
    setAccessToken('expired')
    server.use(
      mock.post(`${API}/auth/refresh`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'no cookie' } }, { status: 401 }),
      ),
    )

    await expect(http.get('/users/me', { auth: true })).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    })
    expect(lost).toHaveBeenCalledOnce()
  })

  it("transforme le corps d'erreur du contrat en ApiError, avec les champs", async () => {
    const error = await http
      .post('/auth/signup', { email: 'bad', password: 'short', password_confirmation: 'x', consent: false })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      fields: {
        email: 'email_invalid',
        password: 'password_too_short',
        password_confirmation: 'passwords_differ',
        consent: 'consent_required',
      },
    })
  })

  it('renvoie NETWORK_ERROR quand le serveur est injoignable', async () => {
    server.use(mock.get(`${API}/catalog`, () => HttpResponse.error()))
    await expect(http.get('/catalog')).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
  })

  it('envoie la langue de l’interface dans Accept-Language', async () => {
    let language: string | null = null
    server.use(
      mock.get(`${API}/catalog`, ({ request }) => {
        language = request.headers.get('Accept-Language')
        return HttpResponse.json({})
      }),
    )
    await http.get('/catalog')
    expect(language).toBe('en')
  })
})
