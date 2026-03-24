'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import Link from 'next/link';

export default function SignInPage() {
  const router = useRouter();
  const locale = useLocale();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email: formData.email,
      password: formData.password,
      redirect: false,
    });

    if (result?.error) {
      setError('Invalid email or password');
      setLoading(false);
    } else if (result?.ok) {
      router.push(`/${locale}`);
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
          <h2 className="text-xl font-bold text-white mb-6 text-center">Sign In</h2>

          {error && (
            <div className="bg-accent-red bg-opacity-20 border border-accent-red text-accent-red p-3 rounded-lg mb-4 text-xs">
              ❌ {error}
            </div>
          )}

          {/* Email Login */}
          <form onSubmit={handleEmailSignIn} className="space-y-4 mb-5">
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

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent-cyan text-dark-bg font-bold py-2 rounded-lg hover:opacity-80 transition disabled:opacity-50 text-sm"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center mb-5">
            <div className="flex-1 border-t border-dark-light"></div>
            <span className="px-2 text-gray-400 text-xs">OR</span>
            <div className="flex-1 border-t border-dark-light"></div>
          </div>

          {/* Google Sign In */}
          <button
  onClick={handleGoogleSignIn}
  className="w-full bg-white text-dark-bg font-bold py-2 rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2 text-sm"
>
  🔵 Continue with Google
</button>

          {/* Sign Up Link */}
          <p className="text-center text-gray-400 mt-5 text-xs">
            Don't have an account?{' '}
            <Link
              href={`/${locale}/auth/signup`}
              className="text-accent-cyan hover:underline font-bold"
            >
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}