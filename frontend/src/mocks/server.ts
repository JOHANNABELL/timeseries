// API simulée pour les tests (Node, sans Service Worker).
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)
