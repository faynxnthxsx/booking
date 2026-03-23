'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';

interface BorrowRequest {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  equipment: { name: string };
}

export default function TrackPage() {
  const t = useTranslations();
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (!user.id) return;

        const res = await fetch('/api/borrow-requests');
        const data = await res.json();
        setRequests(data.filter((r: BorrowRequest) => r.id === user.id));
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'border-l-4 border-accent-green';
      case 'PENDING': return 'border-l-4 border-accent-orange';
      case 'REJECTED': return 'border-l-4 border-accent-red';
      default: return 'border-l-4 border-gray-500';
    }
  };

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">
          {t('track.title')}
        </h1>

        {loading ? (
          <p className="text-gray-400">{t('common.loading')}</p>
        ) : requests.length === 0 ? (
          <p className="text-gray-400">No requests yet</p>
        ) : (
          <div className="space-y-4">
            {requests.map(req => (
              <div
                key={req.id}
                className={`bg-dark-card border border-dark-light rounded-lg p-6 ${getStatusColor(req.status)}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-white">
                    {req.equipment.name}
                  </h3>
                  <span className={`px-3 py-1 rounded text-sm font-bold ${
                    req.status === 'APPROVED' ? 'bg-accent-green text-dark-bg' :
                    req.status === 'PENDING' ? 'bg-accent-orange text-dark-bg' :
                    'bg-accent-red text-dark-bg'
                  }`}>
                    {req.status}
                  </span>
                </div>
                <div className="text-gray-400 text-sm space-y-1">
                  <p>From: {new Date(req.startDate).toLocaleDateString()}</p>
                  <p>To: {new Date(req.endDate).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}