// Préparation commune des tests : vérifications DOM, API simulée, état remis à zéro entre deux tests.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import i18n from '../i18n'
import { setAccessToken } from '../api/httpClient'
import { db } from '../mocks/db'
import { server } from '../mocks/server'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(async () => {
  window.localStorage.clear()
  db.reset()
  setAccessToken(null)
  await i18n.changeLanguage('en')
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())
