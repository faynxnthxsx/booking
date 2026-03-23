'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

interface User {
  id: string;
  email: string;
  name: string;
  department: string;
  avatarUrl?: string;
  lateReturnCount: number;
}

export default function ProfilePage() {
  const t = useTranslations();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/auth');
      return;
    }
    setUser(JSON.parse(userData));
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('session');
    router.push('/auth');
  };

  if (loading) return <p>{t('common.loading')}</p>;
  if (!user) return null;

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">
          {t('profile.title')}
        </h1>

        <div className="bg-dark-card border border-dark-light rounded-lg p-8 space-y-6">
          {/* Avatar */}
          <div className="flex justify-center">
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="w-24 h-24 rounded-full border-2 border-accent-cyan"
            />
          </div>

          {/* User Info */}
          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-sm">Email</label>
              <p className="text-white text-lg font-bold">{user.email}</p>
            </div>

            <div>
              <label className="text-gray-400 text-sm">Name</label>
              <p className="text-white text-lg font-bold">{user.name}</p>
            </div>

            <div>
              <label className="text-gray-400 text-sm">{t('profile.department')}</label>
              <p className="text-white text-lg font-bold">{user.department}</p>
            </div>

            <div>
              <label className="text-gray-400 text-sm">Late Returns</label>
              <p className={`text-lg font-bold ${
                user.lateReturnCount === 0 ? 'text-accent-green' :
                user.lateReturnCount <= 1 ? 'text-accent-orange' :
                'text-accent-red'
              }`}>
                {user.lateReturnCount}
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="w-full bg-accent-red text-white font-bold py-3 rounded hover:opacity-80 transition"
          >
            {t('nav.logout')}
          </button>
        </div>
      </div>
    </main>
  );
}