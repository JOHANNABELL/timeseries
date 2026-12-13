// Garde des pages connectées : pendant la vérification de session on attend,
// sans session on renvoie vers la connexion en gardant la page demandée pour y revenir ensuite.
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { Spinner } from '../components/ui/Feedback'
import { useAuth } from '../contexts/AuthContext'
import { safeNext } from '../lib/safeNext'

export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'checking') return <Spinner />
  if (status === 'signedOut') {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/auth?tab=signin&next=${next}`} replace />
  }
  return <Outlet />
}

/** Pages réservées aux visiteurs (connexion) : une personne connectée va à la page demandée avant la connexion, sinon à son accueil. */
export function GuestOnlyRoute() {
  const { status } = useAuth()
  const [params] = useSearchParams()
  if (status === 'checking') return <Spinner />
  if (status === 'signedIn') return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
