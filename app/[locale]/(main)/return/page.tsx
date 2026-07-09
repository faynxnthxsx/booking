'use client';

import { useState, useEffect, Suspense } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { PackageCheck, Search } from 'lucide-react';
import BorrowReturnTabs from '../../components/BorrowReturnTabs';

type RequestRow = {
  id: string;
  borrower_name: string;
  department: string;
  borrow_date: string;
  return_date: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED';
  equipment: { title: string } | null;
};

function ReturnPageContent() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const [requestId, setRequestId] = useState('');
  const [ticket, setTicket] = useState<RequestRow | null>(null);
  const [searching, setSearching] = useState(false);
  const [returning, setReturning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ daysLate: number } | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const performSearch = async (id: string) => {
    if (!id.trim()) return;
    setSearching(true);
    setError('');
    setResult(null);
    setTicket(null);

    try {
      const { data, error: dbError } = await supabase
        .from('requests')
        .select('*, equipment ( title )')
        .eq('id', id.trim())
        .single();

      if (dbError || !data) throw new Error(locale === 'en' ? 'Request not found' : 'ไม่พบคำขอนี้ในระบบ');
      setTicket(data as unknown as RequestRow);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  // เปิดผ่านลิงก์ QR ที่สแกนมาจากตั๋ว (มี ?id=...) ให้ค้นหาให้อัตโนมัติเลย
  useEffect(() => {
    const idFromLink = searchParams.get('id');
    if (idFromLink) {
      setRequestId(idFromLink);
      performSearch(idFromLink);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(requestId);
  };

  const handleReturn = async () => {
    if (!ticket) return;
    setReturning(true);
    setError('');

    try {
      const res = await fetch(`/api/requests/${ticket.id}/return`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Return failed');

      setResult({ daysLate: data.daysLate });
      setTicket({ ...ticket, status: 'RETURNED' });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setReturning(false);
    }
  };

  return (
    <div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913] !flex !justify-center !pb-32 !font-sans !transition-colors !duration-300">
      <div className="!w-full !max-w-[640px] !px-4 md:!px-8 !flex !flex-col !gap-8" style={{ paddingTop: '4rem' }}>

        <div className="!flex !flex-col !text-left !mb-2 !gap-4">
          <div>
            <h1 className="!text-3xl md:!text-4xl !font-extrabold !text-slate-900 dark:!text-white !tracking-tight !mb-2">
              {locale === 'en' ? 'Return Equipment' : 'คืนอุปกรณ์'}
            </h1>
            <p className="!text-slate-500 dark:!text-slate-400 !text-sm md:!text-base">
              {locale === 'en' ? 'Paste the reference ID / QR code value from the borrow ticket.' : 'วางรหัสอ้างอิง (Ref ID) จากตั๋ว QR ในหน้าติดตามสถานะ เพื่อทำการคืนอุปกรณ์'}
            </p>
          </div>
          <BorrowReturnTabs active="return" />
        </div>

        <form onSubmit={handleSearch} className="!flex !flex-col sm:!flex-row !gap-3 !w-full">
          <input
            type="text"
            placeholder={locale === 'en' ? 'Request reference ID' : 'รหัสอ้างอิงคำขอ (Ref ID)'}
            value={requestId}
            onChange={(e) => setRequestId(e.target.value)}
            className="!flex-1 !bg-white dark:!bg-[#15192b] !px-5 !py-4 !border !border-slate-200 dark:!border-slate-800 !rounded-xl !outline-none focus:!border-blue-500 !transition-all dark:!text-white !text-sm !shadow-sm"
            required
          />
          <button
            type="submit"
            disabled={searching}
            className="!px-8 !py-4 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-xl !font-black !text-sm !tracking-widest !transition-all !shadow-lg disabled:!opacity-50 !flex !items-center !justify-center !gap-2"
          >
            <Search size={16} />
            {searching ? '...' : (locale === 'en' ? 'Find' : 'ค้นหา')}
          </button>
        </form>

        {error && (
          <div className="!p-4 !bg-red-50 dark:!bg-red-500/10 !border-l-4 !border-red-500 !text-red-600 dark:!text-red-400 !text-sm !font-bold !rounded-r-md">
            {error}
          </div>
        )}

        {ticket && (
          <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !p-6 md:!p-8 !shadow-sm !flex !flex-col !gap-5">
            <div className="!flex !justify-between !items-start">
              <div>
                <h3 className="!text-lg !font-black !text-slate-800 dark:!text-white">{ticket.equipment?.title || 'Unknown'}</h3>
                <p className="!text-sm !text-slate-500 dark:!text-slate-400">{ticket.borrower_name} &middot; {ticket.department}</p>
              </div>
              <span className={`!px-2.5 !py-1 !text-[10px] !font-bold !uppercase !rounded-md !border ${
                ticket.status === 'APPROVED' ? '!bg-cyan-100 !text-cyan-700 !border-cyan-200 dark:!bg-cyan-500/10 dark:!text-cyan-400 dark:!border-cyan-500/20' :
                ticket.status === 'RETURNED' ? '!bg-slate-200 !text-slate-600 !border-slate-300 dark:!bg-slate-700/50 dark:!text-slate-400 dark:!border-slate-600/50' :
                '!bg-amber-100 !text-amber-700 !border-amber-200 dark:!bg-amber-500/10 dark:!text-amber-400 dark:!border-amber-500/20'
              }`}>
                {ticket.status}
              </span>
            </div>

            <div className="!bg-slate-50 dark:!bg-[#0b101e] !p-4 !rounded-xl !border !border-slate-100 dark:!border-slate-800 !flex !justify-between !text-sm">
              <span className="!text-slate-500">{locale === 'en' ? 'Due date' : 'กำหนดคืน'}</span>
              <span className="!font-bold dark:!text-white">{new Date(ticket.return_date).toLocaleDateString('th-TH')}</span>
            </div>

            {result ? (
              <div className={`!p-4 !rounded-xl !text-sm !font-bold !text-center ${result.daysLate > 0 ? '!bg-amber-50 !text-amber-700 dark:!bg-amber-500/10 dark:!text-amber-400' : '!bg-cyan-50 !text-cyan-700 dark:!bg-cyan-500/10 dark:!text-cyan-400'}`}>
                {result.daysLate > 0
                  ? (locale === 'en' ? `Returned — ${result.daysLate} day(s) late` : `คืนอุปกรณ์สำเร็จ — คืนช้า ${result.daysLate} วัน`)
                  : (locale === 'en' ? 'Returned on time ✅' : 'คืนอุปกรณ์ตรงเวลา ✅')}
              </div>
            ) : ticket.status === 'APPROVED' ? (
              <button
                onClick={handleReturn}
                disabled={returning}
                className="!w-full !py-4 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-xl !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg disabled:!opacity-50 !flex !items-center !justify-center !gap-2"
              >
                <PackageCheck size={18} />
                {returning ? (locale === 'en' ? 'Processing...' : 'กำลังบันทึก...') : (locale === 'en' ? 'Confirm Return' : 'ยืนยันการคืนอุปกรณ์')}
              </button>
            ) : (
              <p className="!text-sm !text-slate-500 !text-center">
                {ticket.status === 'RETURNED'
                  ? (locale === 'en' ? 'This item has already been returned.' : 'อุปกรณ์นี้ถูกคืนไปแล้ว')
                  : (locale === 'en' ? 'This request is not approved yet, so it cannot be returned.' : 'คำขอนี้ยังไม่ได้รับการอนุมัติ จึงยังคืนไม่ได้')}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReturnPage() {
  return (
    <Suspense fallback={<div className="flex w-full min-h-[50vh] items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div></div>}>
      <ReturnPageContent />
    </Suspense>
  );
}
