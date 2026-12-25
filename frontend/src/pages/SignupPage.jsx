import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Flame, Lock, Mail, Radio, Sparkles, User, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../utils/formatters';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await signup(trimmedName, normalizedEmail, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Could not create account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-obsidian-950 lg:flex-row">
      {/* Left Stadium Hero Panel */}
      <div className="relative flex min-h-[280px] w-full flex-col justify-between overflow-hidden lg:min-h-screen lg:w-[56%] xl:w-[58%]">
        <img
          src="/stadium-hero.jpg"
          alt="International cricket stadium lit up under night floodlights"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950 via-obsidian-950/75 to-obsidian-950/45" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-obsidian-950/65 via-transparent to-obsidian-950/90 lg:block" />

        <div className="relative z-10 flex items-center justify-between p-6 sm:p-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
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

        <div className="relative z-10 p-6 sm:p-10 lg:p-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            Join the Live Cricket Community
          </div>
          <h1 className="mt-4 max-w-xl font-display text-3xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-5xl">
            Predict. Chat. <span className="text-emerald-300">Win Every Over.</span>
          </h1>
          <ul className="mt-6 hidden space-y-2.5 text-sm text-slate-200 sm:block">
            {[
              'Lock predictions before every over and earn +10 / +3 points',
              'Join real-time AI-moderated fan chat during live matches',
              'Ask about any score, player or over',
            ].map((line) => (
              <li key={line} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right Signup Card Panel */}
      <div className="flex w-full flex-1 flex-col justify-center bg-obsidian-950 px-5 py-10 sm:px-10 lg:w-[44%] lg:px-12 xl:w-[42%] xl:px-14">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
          </Link>

          <div className="kb-card border-slate-800/90 bg-obsidian-900/95 p-7 sm:p-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">Create your account</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Free fan account — start playing live predictions in seconds.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Display name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Your name"
                    className="kb-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Gmail address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="you@example.com"
                    className="kb-input pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="At least 6 characters"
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
                <p className="mt-1 text-[11px] text-slate-400">
                  {password.length >= 6 ? '✓ Password length looks good' : 'Minimum 6 characters required'}
                </p>
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="kb-btn-primary w-full text-sm">
                <UserPlus className="h-4 w-4" />
                {loading ? 'Creating account…' : 'Create free account'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-emerald-400 hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
