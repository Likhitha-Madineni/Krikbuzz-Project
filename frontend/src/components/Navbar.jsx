import { startTransition, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BellOff, Flame, Home, LogOut, Menu, Radio, Shield, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

export default function Navbar({ notifEnabled, onToggleNotif }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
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
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
      active
        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30'
        : 'text-slate-300 hover:bg-obsidian-800 hover:text-white'
    }`;

  const isMatchActive = location.pathname.startsWith('/match/');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-obsidian-950/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link to="/" className="group flex items-center gap-2.5" aria-label="Krikbuzz Live home">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-obsidian-950 shadow-emerald transition-transform group-hover:scale-105">
            <Flame className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="leading-none">
            <div className="font-display text-lg font-bold tracking-tight text-white">
              Krikbuzz <span className="text-emerald-400">Live</span>
            </div>
            <div className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">
              Real-Time AI Cricket
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary navigation">
          <Link to="/" className={navLinkClass(location.pathname === '/')}>
            <Home className="h-4 w-4" />
            Home
          </Link>
          <Link to="/match/demo" className={navLinkClass(isMatchActive)}>
            <Radio className="h-4 w-4 text-emerald-400 animate-pulse-live" />
            Live Match Centre
          </Link>
          {isAuthenticated && (
            <Link to="/profile" className={navLinkClass(location.pathname === '/profile')}>
              <User className="h-4 w-4" />
              Profile
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          {onToggleNotif && (
            <button
              type="button"
              onClick={onToggleNotif}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                notifEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700/80 bg-obsidian-900 text-slate-400 hover:border-slate-600 hover:text-white'
              }`}
              title={notifEnabled ? 'Wicket alerts enabled' : 'Enable wicket push notifications'}
              aria-label={notifEnabled ? 'Disable wicket push notifications' : 'Enable wicket push notifications'}
            >
              {notifEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              <span className="hidden lg:inline">{notifEnabled ? 'Alerts On' : 'Alerts'}</span>
            </button>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-obsidian-900 py-1 pl-1.5 pr-3 transition hover:border-emerald-500/40"
              >
                <UserAvatar name={user?.name} size="xs" />
                <span className="max-w-[110px] truncate text-xs font-semibold text-white">{user?.name}</span>
                <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                  isAdmin ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
                }`}>
                  {isAdmin && <Shield className="h-2.5 w-2.5" />}
                  {user?.role?.toUpperCase()}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-700/80 bg-obsidian-900 px-2.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/50 hover:text-rose-300 lg:px-3"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Log out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="kb-btn-secondary h-9 px-4 text-xs">Log in</Link>
              <Link to="/signup" className="kb-btn-primary h-9 px-4 text-xs">Sign up</Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-obsidian-900 text-slate-200 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="border-t border-slate-800 bg-obsidian-950 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link to="/" onClick={() => setMenuOpen(false)} className={navLinkClass(location.pathname === '/')}>
              <Home className="h-4 w-4" /> Home
            </Link>
            <Link to="/match/demo" onClick={() => setMenuOpen(false)} className={navLinkClass(isMatchActive)}>
              <Radio className="h-4 w-4 text-emerald-400" /> Live Match Centre
            </Link>
            {isAuthenticated ? (
              <>
                <div className="mt-1 flex items-center gap-2.5 border-t border-slate-800 px-3.5 pb-1 pt-3">
                  <UserAvatar name={user?.name} size="xs" />
                  <span className="truncate text-sm font-semibold text-white">{user?.name}</span>
                </div>
                <Link to="/profile" onClick={() => setMenuOpen(false)} className={navLinkClass(location.pathname === '/profile')}>
                  <User className="h-4 w-4" /> Profile ({user?.role?.toUpperCase()})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-rose-300 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="kb-btn-secondary h-10 flex-1 text-xs">Log in</Link>
                <Link to="/signup" onClick={() => setMenuOpen(false)} className="kb-btn-primary h-10 flex-1 text-xs">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
