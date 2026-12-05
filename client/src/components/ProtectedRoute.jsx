import { useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'

const CheckingSession = () => (
  <div className="min-h-[60vh] flex items-center justify-center text-zinc-400">
    Checking your session...
  </div>
)

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, checking } = useSelector((state) => state.auth)

  if (checking) return <CheckingSession />
  return isAuthenticated ? children : <Navigate to="/login" />
}

export const AdminRoute = ({ children }) => {
  const { isAuthenticated, user, checking } = useSelector((state) => state.auth)

  if (checking) return <CheckingSession />
  if (!isAuthenticated) return <Navigate to="/login" />
  if (user?.role !== 'admin') return <Navigate to="/" />
  return children
}