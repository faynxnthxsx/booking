'use client';

import { useTranslations } from 'next-intl';

export default function Dashboard() {
  const t = useTranslations();

  return (
    <main className="bg-dark-bg min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-white mb-2">
            {t('dashboard.welcomeMessage')}
          </h1>
          <p className="text-gray-400 text-lg">
            {t('dashboard.title')}
          </p>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 - Pending */}
          <div className="bg-dark-card border border-dark-light rounded-lg p-6 hover:border-accent-cyan transition">
            <div className="text-4xl font-bold text-accent-cyan mb-2">0</div>
            <p className="text-gray-400 text-sm uppercase tracking-wide">{t('track.pending')}</p>
          </div>

          {/* Card 2 - Approved */}
          <div className="bg-dark-card border border-dark-light rounded-lg p-6 hover:border-accent-green transition">
            <div className="text-4xl font-bold text-accent-green mb-2">0</div>
            <p className="text-gray-400 text-sm uppercase tracking-wide">{t('track.approved')}</p>
          </div>

          {/* Card 3 - Available */}
          <div className="bg-dark-card border border-dark-light rounded-lg p-6 hover:border-accent-orange transition">
            <div className="text-4xl font-bold text-accent-orange mb-2">0</div>
            <p className="text-gray-400 text-sm uppercase tracking-wide">{t('equipment.available')}</p>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Placeholder */}
          <div className="lg:col-span-1 bg-dark-card border border-dark-light rounded-lg p-6">
            <h3 className="text-white font-bold mb-4">Menu</h3>
            <div className="space-y-2 text-gray-400 text-sm">
              <p>{t('nav.request')}</p>
              <p>{t('nav.track')}</p>
              <p>{t('nav.equipment')}</p>
              <p>{t('nav.profile')}</p>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 bg-dark-card border border-dark-light rounded-lg p-6">
            <h3 className="text-white font-bold mb-4">Recent Activity</h3>
            <p className="text-gray-400">No data yet</p>
          </div>
        </div>
      </div>
    </main>
  );
}