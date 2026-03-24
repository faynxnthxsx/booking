'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';

interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
}

interface Equipment {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
}

export default function RequestPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    equipmentId: searchParams.get('equipmentId') || '',
    dueDate: '',
  });

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push(`/${locale}/auth`);
      return;
    }
    setUser(JSON.parse(storedUser));

    const fetchEquipment = async () => {
      try {
        const res = await fetch('/api/equipment');
        const data = await res.json();
        setEquipment(Array.isArray(data) ? data.filter((e: Equipment) => e.status === 'AVAILABLE') : []);
      } catch (err) {
        console.error('Error:', err);
      }
    };

    fetchEquipment();
  }, [locale, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (!user) throw new Error('User not logged in');

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          equipmentId: formData.equipmentId,
          dueDate: formData.dueDate,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Request failed');
      }

      setSuccess('✅ Booking created successfully!');
      setFormData({ equipmentId: '', dueDate: '' });
      setTimeout(() => router.push(`/${locale}/track`), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error submitting request');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <p className="text-gray-400 p-8">Loading...</p>;

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Request Equipment</h1>

        {error && (
          <div className="bg-accent-red bg-opacity-20 border border-accent-red text-accent-red p-4 rounded mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-accent-green bg-opacity-20 border border-accent-green text-accent-green p-4 rounded mb-6">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-dark-card border border-dark-light rounded-lg p-8 space-y-6">
          {/* User Info */}
          <div className="bg-dark-light rounded-lg p-6 flex items-center gap-6">
            <img
              src={user.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`}
              alt="avatar"
              className="w-20 h-20 rounded-full"
            />
            <div>
              <h2 className="text-xl font-bold text-white">{user.name}</h2>
              <p className="text-gray-400">{user.email}</p>
            </div>
          </div>

          {/* Equipment */}
          <div>
            <label className="block text-white font-bold mb-3">Equipment *</label>
            <select
              name="equipmentId"
              value={formData.equipmentId}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-3 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
            >
              <option value="">Select Equipment</option>
              {equipment.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.title} - {eq.category}
                </option>
              ))}
            </select>
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-white font-bold mb-3">Return Date *</label>
            <input
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              required
              min={new Date().toISOString().split('T')[0]}
              className="w-full bg-dark-light text-white px-4 py-3 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent-cyan text-dark-bg font-bold py-3 rounded hover:opacity-80 transition disabled:opacity-50"
          >
            {loading ? 'Processing...' : '📝 Create Booking'}
          </button>
        </form>
      </div>
    </main>
  );
}