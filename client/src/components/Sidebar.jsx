
import { NavLink } from 'react-router-dom';

import {
  BookOpenCheck,
  LayoutDashboard,
  FileSearch,
  UserRound,
  FileText,
  Sparkles,
  ShieldCheck,
  BookmarkCheck,
  Activity,
  Bell,
  ClipboardCheck,
  X
} from 'lucide-react';

const links = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/analyze', label: 'New analysis', icon: FileSearch },
  { to: '/profile', label: 'Student profile', icon: UserRound },
  { to: '/report', label: 'Sample report', icon: FileText },
  { to: '/watchlist', label: 'Scholarship watchlist', icon: BookmarkCheck },
  { to: '/monitoring', label: 'Source monitoring', icon: Activity },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/checklist', label: 'Document checklist', icon: ClipboardCheck }
];

export default function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onClose,
  sidebarRef,
  closeButtonRef
}) {
  function closeAfterMobileNavigation() {
    if (window.matchMedia('(max-width: 760px)').matches) {
      onClose?.();
    }
  }

  return (
    <aside
      id="primary-sidebar"
      ref={sidebarRef}
      className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}
      aria-label="Primary navigation"
    >

      <div className="brand">

        <button
          type="button"
          className="brand-toggle"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          aria-expanded={!collapsed}
          aria-controls="primary-sidebar"
        >
          <span className="brand-mark">
            <BookOpenCheck size={21} />
          </span>
        </button>

        <NavLink
          to="/"
          className="brand-copy"
          onClick={closeAfterMobileNavigation}
        >
          <strong>ScholarShift</strong>
          <small>POLICY INTELLIGENCE</small>
        </NavLink>

        <button
          ref={closeButtonRef}
          type="button"
          className="sidebar-close"
          aria-label="Close navigation menu"
          onClick={onClose}
        >
          <X size={19}/>
        </button>

      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav id="primary-sidebar-nav" className="side-nav" aria-label="Workspace">

        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
            onClick={closeAfterMobileNavigation}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}

      </nav>

      <div className="sidebar-bottom">

        <div className="privacy-note">
          <ShieldCheck size={17} />
          <span>
            Student-first analysis<br />
            <small>Your documents stay under your control.</small>
          </span>
        </div>

        <div className="version">
          <Sparkles size={14} />
          Hackathon prototype · v0.1
        </div>

      </div>
    </aside>
  );
}
