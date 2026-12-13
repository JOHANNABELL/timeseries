import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Les tests reprennent la configuration de Vite et tournent dans un DOM simulé (jsdom),
// avec l'API simulée (MSW) à une adresse absolue, car fetch sous Node n'accepte pas d'adresse relative.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      env: { VITE_API_URL: 'http://localhost/api/v1' },
    },
  }),
)
