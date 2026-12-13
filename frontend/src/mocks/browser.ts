// Démarre l'API simulée dans le navigateur (npm run dev:mock). Jamais inclus dans le build de production.
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export async function startMockApi(): Promise<void> {
  const worker = setupWorker(...handlers)
  // Les requêtes hors API (polices, vidéo, modules Vite) passent sans avertissement.
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
  console.info('[API simulée] Active. Compte de démonstration : demo@ts.local / demo-password-123')
}
