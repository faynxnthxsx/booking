'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export default function ReturnPage() {
  const t = useTranslations();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    requestId: '',
    actualReturnDate: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/borrow-requests/${formData.requestId}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actualReturnDate: formData.actualReturnDate,
        }),
      });

      if (!res.ok) throw new Error('Return failed');

      const data = await res.json();
      setSuccess(`Equipment returned! ${data.daysLate > 0 ? `⚠️ ${data.daysLate} days late` : '✅ On time'}`);
      setFormData({ requestId: '', actualReturnDate: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Return Equipment</h1>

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
          {/* Request ID */}
          <div>
            <label className="block text-white font-bold mb-3">Request ID</label>
            <input
              type="text"
              name="requestId"
              value={formData.requestId}
              onChange={handleChange}
              required
              className="w-full bg-dark-light text-white px-4 py-3 rounded border border-dark-light focus:border-accent-cyan outline-none transition"
              placeholder="Enter request ID"
            />
          </div>

          {/* Return Date */}
          <div>
            <label className="block text-white font-bold mb-3">Return Date</label>
            <input
              type="date"
              name="actualReturnDate"
              value={formData.actualReturnDate}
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
            {loading ? 'Processing...' : 'Return Equipment'}
          </button>
        </form>
      </div>
    </main>
  );
}