import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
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
    <AuthLayout title="Log in." intro="Predict overs, join the chat and keep your points.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[15px] font-bold">Email address</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="kb-input min-h-[50px]" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-[15px] font-bold">Password</label>
          <div className="relative">
            <input id="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="kb-input min-h-[50px] pr-14" />
                <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-2 hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
          <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-5 w-5" />
          Remember my email on this device
        </label>

        {error && <p role="alert" className="bg-orange-soft px-4 py-3 font-semibold text-orange-ink">{error}</p>}

        <button type="submit" disabled={loading} className="kb-btn-primary min-h-[50px] w-full text-base">{loading ? 'Logging in' : 'Log in'}</button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6">
        <p>New here? <Link to="/signup" className="kb-link inline-flex min-h-[44px] items-center">Create an account</Link></p>
        <button type="button" onClick={() => setShowForgotHint((v) => !v)} aria-expanded={showForgotHint} className="kb-link min-h-[44px]">Forgot password?</button>
      </div>
      {showForgotHint && <p className="bg-paper-deep px-4 py-3">Passwords cannot be reset yet. Create a new account to keep playing.</p>}
    </AuthLayout>
  );
}
