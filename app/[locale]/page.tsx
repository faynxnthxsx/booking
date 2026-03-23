'use client';

import { useTranslations } from 'next-intl';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface Stats {
  topEquipment: { name: string; count: number }[];
  pending: number;
  approved: number;
  totalEquipment: number;
}

const COLORS = ['#00d9ff', '#00ff88', '#ffb84d', '#ff6b6b', '#4d9cff'];

export default function Dashboard() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        setStats(data);
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    const storedUser = localStorage.getItem('user');
    if (storedUser) setUser(JSON.parse(storedUser));

    fetchStats();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('session');
    localStorage.removeItem('user');
    router.push(`/${locale}/auth`);
  };

  return (
    <div className="flex min-h-screen bg-dark-bg">
      {/* Sidebar */}
      <aside className="w-64 bg-dark-card border-r border-dark-light p-6 sticky top-0 h-screen overflow-y-auto">
        {/* Logo */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-accent-cyan">Equipment</h1>
          <p className="text-gray-400 text-sm">Booking System</p>
        </div>

        {/* User Info */}
        {user && (
          <div className="mb-8 p-4 bg-dark-light rounded-lg border border-dark-light">
            <div className="flex items-center gap-3 mb-3">
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}
                alt="avatar"
                className="w-10 h-10 rounded-full"
              />
              <div>
                <p className="text-white font-bold text-sm">{user.name}</p>
                <p className="text-gray-400 text-xs truncate">{user.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="space-y-2 mb-8">
          <Link
            href={`/${locale}`}
            className="block px-4 py-3 rounded-lg bg-accent-cyan text-dark-bg font-bold transition hover:opacity-80"
          >
            📊 Dashboard
          </Link>
          <Link
            href={`/${locale}/equipment`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            📦 Equipment
          </Link>
          <Link
            href={`/${locale}/request`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            📝 Request
          </Link>
          <Link
            href={`/${locale}/track`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            📍 Track
          </Link>
          <Link
            href={`/${locale}/calendar`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            📅 Calendar
          </Link>
          <Link
            href={`/${locale}/scanner`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            🔲 Scanner
          </Link>
          <Link
            href={`/${locale}/return`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            ↩️ Return
          </Link>
          <Link
            href={`/${locale}/profile`}
            className="block px-4 py-3 rounded-lg text-white hover:bg-dark-light transition"
          >
            👤 Profile
          </Link>
        </nav>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full px-4 py-3 rounded-lg bg-accent-red text-white font-bold hover:opacity-80 transition"
        >
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl font-bold text-white mb-2">
              {t('dashboard.welcomeMessage')}
            </h1>
            <p className="text-gray-400">
              Summary of equipment borrowing and statistics
            </p>
          </div>

          {loading ? (
            <p className="text-gray-400">{t('common.loading')}</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Stats Cards */}
              <div className="space-y-6">
                <div className="bg-dark-card border border-dark-light rounded-lg p-6">
                  <p className="text-gray-400 text-sm mb-2">Total Equipment</p>
                  <p className="text-4xl font-bold text-accent-cyan">
                    {stats?.totalEquipment || 0}
                  </p>
                </div>

                <div className="bg-dark-card border border-dark-light rounded-lg p-6">
                  <p className="text-gray-400 text-sm mb-2">Pending Requests</p>
                  <p className="text-4xl font-bold text-accent-orange">
                    {stats?.pending || 0}
                  </p>
                </div>

                <div className="bg-dark-card border border-dark-light rounded-lg p-6">
                  <p className="text-gray-400 text-sm mb-2">Approved Requests</p>
                  <p className="text-4xl font-bold text-accent-green">
                    {stats?.approved || 0}
                  </p>
                </div>
              </div>

              {/* Pie Chart */}
              <div className="lg:col-span-2 bg-dark-card border border-dark-light rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-6">
                  Top 5 Most Borrowed Equipment
                </h2>
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={stats?.topEquipment || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, count }) => `${name}: ${count}`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {(stats?.topEquipment || []).map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#252d3d',
                        border: '1px solid #2e3847',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}