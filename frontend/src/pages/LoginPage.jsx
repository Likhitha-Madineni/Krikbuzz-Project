import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Flame, Lock, LogIn, Mail, Radio, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../utils/formatters';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/match/demo';

  const [email, setEmail] = useState(() => localStorage.getItem('krikbuzz_remember_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('krikbuzz_remember_email')));
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
      if (rememberMe) {
        localStorage.setItem('krikbuzz_remember_email', email.trim());
      } else {
        localStorage.removeItem('krikbuzz_remember_email');
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-obsidian-950 lg:flex-row">
      {/* Left Stadium Hero Panel */}
      <div className="relative flex min-h-[300px] w-full flex-col justify-between overflow-hidden lg:min-h-screen lg:w-[56%] xl:w-[58%]">
        <img
          src="/stadium-hero.jpg"
          alt="International cricket stadium lit up under night floodlights"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-obsidian-950/75 to-obsidian-950/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian-950/65 via-transparent to-obsidian-950/90 hidden lg:block" />

        {/* Top Branding */}
        <div className="relative z-10 flex items-center justify-between p-6 sm:p-10">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-obsidian-950 shadow-emerald">
              <Flame className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div className="leading-none">
              <div className="font-display text-xl font-bold tracking-tight text-white">
                Krikbuzz <span className="text-emerald-400">Live</span>
              </div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-300">
                Real-Time AI Cricket
              </div>
            </div>
          </Link>

          <Link
            to="/match/demo"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-obsidian-950/60 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:border-emerald-400/60 hover:text-emerald-300"
          >
            <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse-live" />
            Watch Live
          </Link>
        </div>

        {/* Center / Bottom Hero Copy */}
        <div className="relative z-10 p-6 sm:p-10 lg:p-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Live Broadcast Platform
          </div>
          <h1 className="mt-4 max-w-xl font-display text-3xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-[52px]">
            Every Ball. Every Moment. <span className="text-emerald-300">Live.</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-100 drop-shadow-[0_1px_8px_rgba(0,0,0,0.9)] sm:text-base">
            Live scores, AI ball-by-ball commentary, over predictions, and instant answers
            about the match.
          </p>

          <div className="mt-8 hidden grid-cols-3 gap-3 sm:grid max-w-lg">
            {[
              { icon: Zap, value: '< 1 sec', label: 'Live Updates' },
              { icon: Sparkles, value: 'AI', label: 'Commentary' },
              { icon: ShieldCheck, value: 'Every ball', label: 'Verified Stats' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/10 bg-obsidian-950/65 p-3.5 backdrop-blur-md"
              >
                <item.icon className="h-4 w-4 text-emerald-400" />
                <div className="mt-2 font-display text-base font-bold text-white">{item.value}</div>
                <div className="text-[11px] text-slate-400">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="relative flex w-full flex-1 flex-col justify-center bg-obsidian-950 px-5 py-10 sm:px-10 lg:w-[44%] lg:px-12 xl:w-[42%] xl:px-14">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
          </Link>

          <div className="kb-card border-slate-800/90 bg-obsidian-900/95 p-7 sm:p-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">Sign in to Krikbuzz Live</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Predict every over, join moderated fan chat, and track your rank.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="kb-input pl-10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="text-xs font-semibold text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotHint((v) => !v)}
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="kb-input pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {showForgotHint && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-200">
                  Please contact support or create a new account if you&apos;ve forgotten your password.
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-400 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-obsidian-950 text-emerald-500 focus:ring-emerald-500/30"
                />
                Remember my email on this device
              </label>

              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="kb-btn-primary w-full text-sm">
                <LogIn className="h-4 w-4" />
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-400">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-semibold text-emerald-400 hover:underline">
                Create free account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
