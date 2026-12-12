import { Bell, CircleHelp, LogOut } from 'lucide-react';

import { Link, useNavigate } from 'react-router-dom';

import Sidebar from './Sidebar.jsx';

import { useAuth } from '../context/AuthContext.jsx';

export default function AppShell({
  children,
  eyebrow = 'SCHOLARSHIP INTELLIGENCE',
  title = 'Your workspace'
}) {
  const { user, signOut } = useAuth();

  const navigate = useNavigate();

  function handleSignOut() {
    signOut();

    navigate('/login', {
      replace: true
    });
  }

  return (
    <div className="app-layout">

      <Sidebar/>

      <main className="main-area">

        <header className="topbar">

          <div className="mobile-brand">
            ScholarShift
          </div>

          <div className="topbar-right">

            <span className="topbar-help">
              <CircleHelp size={16}/>
              Help centre
            </span>

            <Link
              to="/notifications"
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={18}/>
            </Link>

            <div className="avatar">
              {(user?.name || 'S').charAt(0).toUpperCase()}
            </div>

            <button
              type="button"
              className="button button-small button-outline"
              onClick={handleSignOut}
            >
              <LogOut size={15}/>
              Sign out
            </button>

          </div>

        </header>

        <div className="page-wrap">

          <div className="page-heading">

            <div>
              <div className="eyebrow">{eyebrow}</div>
              <h1>{title}</h1>
            </div>

            <div className="prototype-pill">
              <span/>
              Prototype environment
            </div>

          </div>

          {children}

        </div>

      </main>

    </div>
  );
}