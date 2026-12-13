// Rendu de l'application complète à une adresse donnée, sans navigateur réel.
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AppRoutes, UserScopedData } from '../App'
import { AuthProvider } from '../contexts/AuthContext'

export function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <UserScopedData>
          <AppRoutes />
        </UserScopedData>
      </AuthProvider>
    </MemoryRouter>,
  )
}
