import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/login/Login'
import Dashboard from './pages/dashboard/Dashboard'
import TestCreation from './pages/test-creation/TestCreation'
import QuestionCreation from './pages/test-creation/QuestionCreation'
import TestTracking from './pages/test-tracking/TestTracking'
import ProtectedRoute from './routes/ProtectedRoute'
import PublicRoute from './routes/PublicRoute'

function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-creation"
        element={
          <ProtectedRoute>
            <TestCreation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-creation/edit/:testId"
        element={
          <ProtectedRoute>
            <TestCreation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-creation/questions"
        element={
          <ProtectedRoute>
            <QuestionCreation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-tracking"
        element={
          <ProtectedRoute>
            <TestTracking />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
