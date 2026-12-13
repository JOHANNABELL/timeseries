// Ajoute les vérifications DOM (toBeInTheDocument, toHaveAttribute…) et vide le DOM après chaque test.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import '../i18n'

afterEach(() => {
  cleanup()
})
