// Fournisseurs et routes de l'application. Les pages lourdes sont chargées à la demande.
import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Spinner } from './components/ui/Feedback'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { DataProvider } from './contexts/DataContext'
import { GuestOnlyRoute, ProtectedRoute } from './routes/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import NotFoundPage from './pages/NotFoundPage'

const AuthPage = lazy(() => import('./pages/AuthPage'))
const ConfirmEmailPage = lazy(() => import('./pages/ConfirmEmailPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AnalysesPage = lazy(() => import('./pages/AnalysesPage'))
const AnalysisFormPage = lazy(() => import('./pages/AnalysisFormPage'))
const ResultsPage = lazy(() => import('./pages/ResultsPage'))
const DocsPage = lazy(() => import('./pages/DocsPage'))
const MatrixPage = lazy(() => import('./pages/MatrixPage'))

export function AppRoutes() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="/docs/:slug" element={<DocsPage />} />
        <Route path="/matrix" element={<MatrixPage />} />
        <Route path="/confirm-email" element={<ConfirmEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<GuestOnlyRoute />}>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/forgot-password" element={<AuthPage initialView="forgot" />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<DashboardPage />} />
          <Route path="/analyses" element={<AnalysesPage />} />
          <Route path="/analysis/new" element={<AnalysisFormPage />} />
          <Route path="/analysis/:id" element={<ResultsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

/** Les données d'un utilisateur sont oubliées dès qu'il se déconnecte : le DataProvider repart à zéro. */
export function UserScopedData({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return <DataProvider key={user?.user_id ?? 'guest'}>{children}</DataProvider>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UserScopedData>
          <AppRoutes />
        </UserScopedData>
      </AuthProvider>
    </BrowserRouter>
  )
}
