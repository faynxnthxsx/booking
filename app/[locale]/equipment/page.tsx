'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useLocale } from 'next-intl';

interface Equipment {
  id: string;
  name: string;
  description: string;
  status: string;
  imageUrl?: string;
  category: { name: string };
}

export default function EquipmentPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEquipment = async () => {
      try {
        const res = await fetch('/api/equipment');
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        setEquipment(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error:', err);
        setError('Failed to load equipment');
        setEquipment([]);
      } finally {
        setLoading(false);
      }
    };

    fetchEquipment();
  }, []);

  const filteredEquipment =
    Array.isArray(equipment) && filter === 'ALL'
      ? equipment
      : Array.isArray(equipment)
      ? equipment.filter((e) => e.status === filter)
      : [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="px-3 py-1 bg-accent-green text-dark-bg rounded text-sm font-bold">
            ✅ Available
          </span>
        );
      case 'BROKEN':
        return (
          <span className="px-3 py-1 bg-accent-red text-white rounded text-sm font-bold">
            ❌ Broken
          </span>
        );
      case 'MAINTENANCE':
        return (
          <span className="px-3 py-1 bg-accent-orange text-dark-bg rounded text-sm font-bold">
            🔧 Maintenance
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 bg-gray-500 text-white rounded text-sm font-bold">
            {status}
          </span>
        );
    }
  };

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-white">Equipment List</h1>
          <Link
            href={`/${locale}/request`}
            className="px-6 py-3 bg-accent-cyan text-dark-bg rounded-lg font-bold hover:opacity-80 transition"
          >
            📝 Request Equipment
          </Link>
        </div>

        {error && (
          <div className="bg-accent-red bg-opacity-20 border border-accent-red text-accent-red p-4 rounded mb-6">
            {error}
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-4 mb-8 flex-wrap">
          {['ALL', 'AVAILABLE', 'BROKEN', 'MAINTENANCE'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded font-bold transition ${
                filter === status
                  ? 'bg-accent-cyan text-dark-bg'
                  : 'bg-dark-card text-white border border-dark-light hover:border-accent-cyan'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Equipment Grid */}
        {loading ? (
          <p className="text-gray-400">{t('common.loading')}</p>
        ) : filteredEquipment.length === 0 ? (
          <p className="text-gray-400">No equipment found</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEquipment.map((item) => (
              <div
                key={item.id}
                className="bg-dark-card border border-dark-light rounded-lg overflow-hidden hover:border-accent-cyan transition"
              >
                <div className="w-full h-48 bg-dark-light flex items-center justify-center text-gray-500">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-500">No Image</span>
                  )}
                </div>

                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">
                      {item.name}
                    </h3>
                    <p className="text-gray-400 text-sm">{item.description}</p>
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-dark-light">
                    <span className="text-gray-400 text-sm">
                      {item.category.name}
                    </span>
                    {getStatusBadge(item.status)}
                  </div>

                  {item.status === 'AVAILABLE' && (
                    <Link
                      href={`/${locale}/request?equipmentId=${item.id}`}
                      className="w-full block text-center px-4 py-2 bg-accent-cyan text-dark-bg rounded font-bold hover:opacity-80 transition mt-4"
                    >
                      Request Now
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}