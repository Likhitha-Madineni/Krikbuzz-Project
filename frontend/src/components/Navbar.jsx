import { startTransition, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/** The orange K tile with the name beside it. */
export function Brand({ onDark = false }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="flex h-10 w-9 items-center justify-center rounded-[3px] bg-orange font-display text-2xl font-bold leading-none text-ink" aria-hidden="true">
        <span className="pt-1">K</span>
      </span>
      <span className="headline whitespace-nowrap pt-1 text-[1.35rem] uppercase">
        Krikbuzz <span className={onDark ? 'text-orange' : 'text-orange-ink'}>Live</span>
      </span>
    </span>
  );
}

export default function Navbar({ notifEnabled, onToggleNotif }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    // The router navigates inside a transition. Sharing it makes the route and auth state
    // change together, so ProtectedRoute cannot redirect to /login first.
    startTransition(() => {
      logout();
      setMenuOpen(false);
      navigate('/');
    });
  };

  const navLinkClass = (active) =>
    `inline-flex min-h-[44px] min-w-[44px] items-center justify-center border-b-[3px] text-[15px] transition-colors ${
      active ? 'border-orange font-bold' : 'border-transparent font-medium hover:border-line-strong'
    }`;

  const isMatchActive = location.pathname.startsWith('/match/');

  const links = (
    <>
      <Link to="/" onClick={() => setMenuOpen(false)} aria-current={location.pathname === '/' ? 'page' : undefined} className={navLinkClass(location.pathname === '/')}>Home</Link>
      <Link to="/match/demo" onClick={() => setMenuOpen(false)} aria-current={isMatchActive ? 'page' : undefined} className={navLinkClass(isMatchActive)}>Live Match</Link>
      {isAuthenticated && (
        <Link to="/profile" onClick={() => setMenuOpen(false)} aria-current={location.pathname === '/profile' ? 'page' : undefined} className={navLinkClass(location.pathname === '/profile')}>Profile</Link>
      )}
      {onToggleNotif && (
        <button type="button" onClick={onToggleNotif} aria-pressed={notifEnabled} title={notifEnabled ? 'Wicket alerts are on' : 'Get an alert when a wicket falls'} className={`${navLinkClass(false)} gap-2`}>
          Alerts
          <span className={`rounded-md px-1.5 py-0.5 text-xs font-bold leading-none ${notifEnabled ? 'bg-orange text-ink' : 'bg-paper-deep text-ink-2'}`}>{notifEnabled ? 'On' : 'Off'}</span>
        </button>
      )}
    </>
  );

  const account = isAuthenticated ? (
    <>
      <span className="max-w-[160px] truncate text-[15px] font-bold" title={user?.name}>{user?.name}</span>
      <button type="button" onClick={handleLogout} className="kb-btn-dark" aria-label="Log out">Log out</button>
    </>
  ) : (
    <>
      <Link to="/login" onClick={() => setMenuOpen(false)} className="inline-flex min-h-[44px] items-center px-3 text-[15px] font-bold underline-offset-4 hover:underline">Log in</Link>
      <Link to="/signup" onClick={() => setMenuOpen(false)} className="kb-btn-dark px-6">Sign up</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper pt-[env(safe-area-inset-top)]">
      <div className="wrap flex min-h-[72px] items-center gap-6">
        <Link to="/" aria-label="Krikbuzz Live home" className="inline-flex min-h-[44px] items-center"><Brand /></Link>
        <nav className="mx-auto hidden items-center gap-8 md:flex" aria-label="Primary navigation">{links}</nav>
        <div className="hidden items-center gap-4 md:flex">{account}</div>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="-mr-2.5 ml-auto inline-flex h-11 w-11 items-center justify-center md:hidden"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <div className="wrap animate-rise border-t border-line pb-5 pt-2 md:hidden">
          <nav className="flex flex-col items-start gap-1" aria-label="Primary navigation">{links}</nav>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">{account}</div>
        </div>
      )}
    </header>
  );
}
