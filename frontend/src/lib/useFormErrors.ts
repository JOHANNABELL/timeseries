// Transforme une erreur d'API en messages traduits : un message général et un message par champ.
// Les champs en erreur viennent du serveur (`fields` de 422 VALIDATION_ERROR) : aucune règle n'est dupliquée ici.
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, errorCode } from '../api/httpClient'

export interface FormErrors {
  general: string | null
  code: string | null
  fields: Record<string, string>
}

const EMPTY: FormErrors = { general: null, code: null, fields: {} }

export function useFormErrors() {
  const { t, i18n } = useTranslation()
  const [errors, setErrors] = useState<FormErrors>(EMPTY)

  const fromError = useCallback(
    (error: unknown) => {
      const code = errorCode(error)
      const fields: Record<string, string> = {}
      if (error instanceof ApiError) {
        for (const [field, reason] of Object.entries(error.fields)) {
          // Raison connue des fichiers de textes (password_too_short…), sinon le message général.
          fields[field] = i18n.exists(`errors.${reason}`)
            ? t(`errors.${reason}`)
            : t('errors.VALIDATION_ERROR')
        }
      }
      setErrors({ general: t(`errors.${code}`), code, fields })
    },
    [t, i18n],
  )

  const clear = useCallback(() => setErrors(EMPTY), [])

  return { errors, fromError, clear }
}
