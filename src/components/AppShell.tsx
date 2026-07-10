import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import '../styles/app-shell.css';

export function AppShell() {
  const { logout, userEmail } = useAuth();

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Gestionale parrucchiere</p>
          <NavLink to="/" className="brand">
            Lu Scapijato
          </NavLink>
        </div>
        <div className="topbar-actions">
          <span className="user-badge">{userEmail}</span>
          <button type="button" className="secondary-button" onClick={() => void logout()}>
            Esci
          </button>
        </div>
      </header>
      <main className="page-shell">
        <Outlet />
      </main>
    </div>
  );
}
