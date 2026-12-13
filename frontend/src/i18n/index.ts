// Traductions de l'interface.
// Tous les textes affichés viennent de locales/en.json et locales/fr.json : aucun texte écrit en dur dans les composants.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import fr from './locales/fr.json'

export const LANGUAGES = ['en', 'fr'] as const
export type Language = (typeof LANGUAGES)[number]

// Même clé que dans les maquettes, pour garder le choix de langue d'une visite à l'autre.
const STORAGE_KEY = 'ts_lang'
const DEFAULT_LANGUAGE: Language = 'en'

function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language)
}

// localStorage peut être absent ou refuser l'accès (navigation privée, iframe) : on ne doit jamais planter.
function readStoredLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return isLanguage(stored) ? stored : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

function storeLanguage(language: Language): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Choix non mémorisé : sans conséquence, la langue reste appliquée pour cette visite.
  }
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr } },
  lng: readStoredLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...LANGUAGES],
  // React échappe déjà le texte : un second échappement afficherait des &amp; à l'écran.
  interpolation: { escapeValue: false },
  // Les pages de documentation sont des tableaux de blocs : on les lit avec t(key, { returnObjects: true }).
  returnObjects: false,
})

// Garde <html lang> à jour (lecteurs d'écran, césure) et mémorise le choix.
function applyLanguage(language: string): void {
  document.documentElement.lang = language
  if (isLanguage(language)) storeLanguage(language)
}
applyLanguage(i18n.language)
i18n.on('languageChanged', applyLanguage)

export default i18n
