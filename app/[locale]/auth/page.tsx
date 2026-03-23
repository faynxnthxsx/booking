'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

export default function AuthPage() {
  const t = useTranslations();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    department: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : formData;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Auth failed');
      }

      // Save session + redirect
      const data = await res.json();
      localStorage.setItem('session', JSON.stringify(data.session));
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/en');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-card border border-dark-light rounded-lg p-8">
        <h1 className="text-3xl font-bold text-white mb-6 text-center">
          {isLogin ? 'Login' : 'Register'}
        </h1>

        {error && (
          <div className="bg-accent-red bg-opacity-20 border border-accent-red text-accent-red p-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-2 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
              placeholder="your@email.com"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-gray-400 text-sm mb-2">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-2 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
              placeholder="••••••••"
            />
          </div>

          {/* Register Only Fields */}
          {!isLogin && (
            <>
              <div>
                <label className="block text-gray-400 text-sm mb-2">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full bg-dark-light text-white px-4 py-2 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
                  placeholder="Your Name"
                />
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-2">Department</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  className="w-full bg-dark-light text-white px-4 py-2 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
                  placeholder="Department Name"
                />
              </div>
            </>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent-cyan text-dark-bg font-bold py-2 rounded hover:opacity-80 transition disabled:opacity-50"
          >
            {loading ? 'Loading...' : isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        {/* Toggle */}
        <p className="text-center text-gray-400 mt-6 text-sm">
          {isLogin ? "Don't have account? " : 'Already have account? '}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-accent-cyan hover:underline"
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </main>
  );
}