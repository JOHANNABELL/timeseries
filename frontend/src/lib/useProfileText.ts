import { useTranslation } from 'react-i18next'
import { profileKeyLabel } from './format'

/** Résumé d'un profil : ["noise.low", "horizon.short"] → « Faible · Court ». */
export function useProfileText(): (keys: string[]) => string {
  const { t } = useTranslation()
  return (keys) => keys.map((key) => profileKeyLabel(t, key, true)).join(' · ')
}
