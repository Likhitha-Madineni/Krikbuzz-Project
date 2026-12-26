import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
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
    <AuthLayout title="Join the match." intro="A free account lets you predict overs and join the chat.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label htmlFor="name" className="mb-1.5 block text-[15px] font-bold">Display name</label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            className="kb-input min-h-[50px]"
          />
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[15px] font-bold">Email address</label>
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
            className="kb-input min-h-[50px]"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-[15px] font-bold">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              aria-describedby="password-hint"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              className="kb-input min-h-[50px] pr-14"
            />
                <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-2 hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
          <p id="password-hint" className="mt-1.5 text-sm text-ink-2">{password.length >= 6 ? 'Password length is good' : 'At least 6 characters'}</p>
        </div>

        {error && <p role="alert" className="bg-orange-soft px-4 py-3 font-semibold text-orange-ink">{error}</p>}

        <button type="submit" disabled={loading} className="kb-btn-primary min-h-[50px] w-full text-base">{loading ? 'Creating your account' : 'Create account'}</button>
      </form>
      <p className="mt-5">Already have an account? <Link to="/login" className="kb-link inline-flex min-h-[44px] items-center">Log in</Link></p>
    </AuthLayout>
  );
}
