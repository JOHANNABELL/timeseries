import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import './i18n'
import App from './App.tsx'

async function start() {
  // API simulée seulement si on la demande en développement (npm run dev:mock).
  // En production cette branche disparaît du build : msw n'est jamais livré.
  if (import.meta.env.DEV && import.meta.env.VITE_API_MOCK === 'true') {
    const { startMockApi } = await import('./mocks/browser')
    await startMockApi()
  }

  const root = document.getElementById('root')
  if (!root) throw new Error('Élément #root introuvable dans index.html')

  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void start()
