import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import { ClientDetailPage } from './pages/ClientDetailPage';
import { ClientFormPage } from './pages/ClientFormPage';
import { ClientsPage } from './pages/ClientsPage';
import { LoginPage } from './pages/LoginPage';
import { RemindersPage } from './pages/RemindersPage';
import { ServiceFormPage } from './pages/ServiceFormPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<ClientsPage />} />
            <Route path="reminders" element={<RemindersPage />} />
            <Route path="clients/new" element={<ClientFormPage mode="create" />} />
            <Route path="clients/:clientId" element={<ClientDetailPage />} />
            <Route path="clients/:clientId/edit" element={<ClientFormPage mode="edit" />} />
            <Route
              path="clients/:clientId/services/new"
              element={<ServiceFormPage mode="create" />}
            />
            <Route
              path="clients/:clientId/services/:serviceId/edit"
              element={<ServiceFormPage mode="edit" />}
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
