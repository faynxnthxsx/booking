'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import Html5QrcodePlugin from '../components/Html5QrcodePlugin';
export default function ScannerPage() {
  const t = useTranslations();
  const [scannedData, setScannedData] = useState('');
  const [borrowInfo, setBorrowInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onNewScanResult = async (decodedText: string) => {
    setScannedData(decodedText);
    setLoading(true);
    setError('');

    try {
      // Assume QR code contains request ID
      const res = await fetch(`/api/borrow-requests?id=${decodedText}`);
      if (!res.ok) throw new Error('Request not found');

      const data = await res.json();
      setBorrowInfo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error scanning');
      setBorrowInfo(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-dark-bg p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">QR Code Scanner</h1>

        {error && (
          <div className="bg-accent-red bg-opacity-20 border border-accent-red text-accent-red p-4 rounded mb-6">
            {error}
          </div>
        )}

        {/* Scanner */}
        <div className="bg-dark-card border border-dark-light rounded-lg p-6 mb-8">
          <Html5QrcodePlugin
            fps={10}
            qrbox={250}
            disableFlip={false}
            qrCodeSuccessCallback={onNewScanResult}
            qrCodeErrorCallback={() => {}}
          />
        </div>

        {/* Scanned Data */}
        {scannedData && (
          <div className="bg-dark-card border border-dark-light rounded-lg p-6 mb-8">
            <h2 className="text-xl font-bold text-white mb-4">Scanned QR Code</h2>
            <p className="text-gray-400 break-all">{scannedData}</p>
          </div>
        )}

        {/* Borrow Info */}
        {borrowInfo && (
          <div className="bg-dark-card border border-dark-light rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4">Request Details</h2>
            <div className="space-y-2 text-gray-400">
              <p><strong className="text-white">Equipment:</strong> {borrowInfo.equipment?.name}</p>
              <p><strong className="text-white">User:</strong> {borrowInfo.user?.name}</p>
              <p><strong className="text-white">Status:</strong> {borrowInfo.status}</p>
              <p><strong className="text-white">From:</strong> {new Date(borrowInfo.startDate).toLocaleDateString()}</p>
              <p><strong className="text-white">To:</strong> {new Date(borrowInfo.endDate).toLocaleDateString()}</p>
            </div>
          </div>
        )}

        {loading && <p className="text-gray-400">{t('common.loading')}</p>}
      </div>
    </main>
  );
}