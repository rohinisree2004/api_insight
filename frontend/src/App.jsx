import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ApiTester from './pages/ApiTester';
import Endpoints from './pages/Endpoints';
import Monitoring from './pages/Monitoring';
import Incidents from './pages/Incidents';
import Settings from './pages/Settings';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/dashboard"
            element={
              <AppLayout title="Dashboard">
                <Dashboard />
              </AppLayout>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedRoute>
                <AppLayout title="Projects">
                  <Projects />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/tester"
            element={
              <AppLayout title="API Tester">
                <ApiTester />
              </AppLayout>
            }
          />
          <Route
            path="/endpoints"
            element={
              <ProtectedRoute>
                <AppLayout title="Endpoints">
                  <Endpoints />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/monitoring"
            element={
              <ProtectedRoute>
                <AppLayout title="Monitoring">
                  <Monitoring />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents"
            element={
              <AppLayout title="Incidents">
                <Incidents />
              </AppLayout>
            }
          />
          <Route
            path="/settings"
            element={
              <AppLayout title="Settings">
                <Settings />
              </AppLayout>
            }
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
