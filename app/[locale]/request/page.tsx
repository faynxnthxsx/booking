'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export default function RequestPage() {
  const t = useTranslations();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    equipmentId: '',
    startDate: '',
    endDate: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (!user.id) throw new Error('Please login first');

      const res = await fetch('/api/borrow-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          equipmentId: formData.equipmentId,
          startDate: formData.startDate,
          endDate: formData.endDate,
        }),
      });

      if (!res.ok) throw new Error('Request failed');

      const data = await res.json();
      setSuccess(`Request submitted! Status: ${data.status}`);
      setFormData({ equipmentId: '', startDate: '', endDate: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">
          {t('request.title')}
        </h1>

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
          {/* Equipment Selection */}
          <div>
            <label className="block text-white font-bold mb-3">
              {t('request.equipment')}
            </label>
            <select
              name="equipmentId"
              value={formData.equipmentId}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-3 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
            >
              <option value="">Select Equipment</option>
              <option value="equip1">Laptop Dell</option>
              <option value="equip2">Projector Sony</option>
              <option value="equip3">Camera Canon</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-white font-bold mb-3">
              {t('request.borrowDate')}
            </label>
            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-3 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-white font-bold mb-3">
              {t('request.returnDate')}
            </label>
            <input
              type="date"
              name="endDate"
              value={formData.endDate}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-3 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent-cyan text-dark-bg font-bold py-3 rounded hover:opacity-80 transition disabled:opacity-50"
          >
            {loading ? 'Submitting...' : t('request.submit')}
          </button>
        </form>
      </div>
    </main>
  );
}