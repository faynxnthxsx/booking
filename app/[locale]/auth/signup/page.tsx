'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { signIn } from 'next-auth/react';

export default function SignUpPage() {
  const router = useRouter();
  const locale = useLocale();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Registration failed');
      }

      setSuccess('✅ Account created! Signing you in...');
      setTimeout(() => {
        signIn('credentials', {
          email: formData.email,
          password: formData.password,
          redirect: true,
          callbackUrl: `/${locale}`,
        });
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    signIn('google', { callbackUrl: `/${locale}` });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-bg via-dark-card to-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white mb-1">Equipment</h1>
          <p className="text-sm text-gray-400">Booking System</p>
        </div>

        {/* Card */}
        <div className="bg-dark-card border border-dark-light rounded-xl p-6 shadow-2xl">
          <h2 className="text-xl font-bold text-white mb-6 text-center">Create Account</h2>

          {error && (
            <div className="bg-accent-red bg-opacity-20 border border-accent-red text-accent-red p-3 rounded-lg mb-4 text-xs">
              ❌ {error}
            </div>
          )}

          {success && (
            <div className="bg-accent-green bg-opacity-20 border border-accent-green text-accent-green p-3 rounded-lg mb-4 text-xs">
              {success}
            </div>
          )}

          {/* Sign Up Form */}
          <form onSubmit={handleSubmit} className="space-y-3 mb-5">
            <div>
              <label className="block text-gray-300 text-xs font-bold mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full bg-dark-light text-white px-3 py-2 rounded-lg border border-dark-light focus:border-accent-cyan focus:outline-none transition text-sm"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-gray-300 text-xs font-bold mb-1.5">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full bg-dark-light text-white px-3 py-2 rounded-lg border border-dark-light focus:border-accent-cyan focus:outline-none transition text-sm"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-gray-300 text-xs font-bold mb-1.5">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full bg-dark-light text-white px-3 py-2 rounded-lg border border-dark-light focus:border-accent-cyan focus:outline-none transition text-sm"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="block text-gray-300 text-xs font-bold mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                className="w-full bg-dark-light text-white px-3 py-2 rounded-lg border border-dark-light focus:border-accent-cyan focus:outline-none transition text-sm"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent-cyan text-dark-bg font-bold py-2 rounded-lg hover:opacity-80 transition disabled:opacity-50 text-sm"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center mb-5">
            <div className="flex-1 border-t border-dark-light"></div>
            <span className="px-2 text-gray-400 text-xs">OR</span>
            <div className="flex-1 border-t border-dark-light"></div>
          </div>

          {/* Google Sign Up */}
          <button
            onClick={handleGoogleSignIn}
            className="w-full bg-white text-dark-bg font-bold py-2 rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2 text-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Google
          </button>

          {/* Sign In Link */}
          <p className="text-center text-gray-400 mt-5 text-xs">
            Already have an account?{' '}
            <Link
              href={`/${locale}/auth/signin`}
              className="text-accent-cyan hover:underline font-bold"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}