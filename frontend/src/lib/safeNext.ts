/** Adresse de retour après connexion : seulement un chemin interne, jamais un autre site (pas de redirection ouverte). */
export function safeNext(value: string | null): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')
    ? value
    : '/home'
}
