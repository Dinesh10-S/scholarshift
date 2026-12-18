import { useEffect, useRef, useState } from 'react';

import { Bell, CircleHelp, LogOut, Menu } from 'lucide-react';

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const sidebarRef = useRef(null);
  const closeButtonRef = useRef(null);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
    menuButtonRef.current?.focus();
  }

  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }

    const mobileBreakpoint = window.matchMedia('(max-width: 760px)');

    if (!mobileBreakpoint.matches) {
      setMobileMenuOpen(false);
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMobileMenu();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusableElements = Array.from(
        sidebarRef.current?.querySelectorAll(
          'a[href], button:not([disabled])'
        ) || []
      ).filter(element => element.getClientRects().length > 0);

      if (!focusableElements.length) {
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const focusIsOutside = !sidebarRef.current?.contains(
        document.activeElement
      );

      if (
        event.shiftKey &&
        (document.activeElement === firstElement || focusIsOutside)
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === lastElement || focusIsOutside)
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    function handleBreakpointChange(event) {
      if (!event.matches) {
        setMobileMenuOpen(false);
        sidebarRef.current
          ?.querySelector('.brand-toggle')
          ?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    mobileBreakpoint.addEventListener('change', handleBreakpointChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener('keydown', handleKeyDown);
      mobileBreakpoint.removeEventListener('change', handleBreakpointChange);
    };
  }, [mobileMenuOpen]);

  function handleSignOut() {
    signOut();

    navigate('/login', {
      replace: true
    });
  }

  return (
    <div className="app-layout">

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(value => !value)}
        mobileOpen={mobileMenuOpen}
        onClose={closeMobileMenu}
        sidebarRef={sidebarRef}
        closeButtonRef={closeButtonRef}
      />

      {mobileMenuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={closeMobileMenu}
        />
      )}

      <main
        className={`main-area ${sidebarCollapsed ? 'sidebar-collapsed-main' : ''}`}
      >

        <header className="topbar">

          <button
            ref={menuButtonRef}
            type="button"
            className="menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-sidebar"
            onClick={() => (
              mobileMenuOpen
                ? closeMobileMenu()
                : setMobileMenuOpen(true)
            )}
          >
            <Menu size={19}/>
          </button>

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