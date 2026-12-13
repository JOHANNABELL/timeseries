import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import i18n from './i18n'
import en from './i18n/locales/en.json'
import fr from './i18n/locales/fr.json'

describe('changement de langue', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('affiche les textes anglais par défaut', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en.home.time_series_prediction_models)
  })

  it('passe en français, met à jour <html lang> et mémorise le choix', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'fr' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(fr.home.time_series_prediction_models)
    expect(screen.getByRole('button', { name: 'fr' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.lang).toBe('fr')
    expect(window.localStorage.getItem('ts_lang')).toBe('fr')
  })
})
