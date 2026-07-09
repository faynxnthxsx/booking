'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import QRCode from 'react-qr-code';

export default function TrackPage() {
  const locale = useLocale();
  const t = useTranslations('track');

  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [baseUrl, setBaseUrl] = useState('');

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // โชว์ประวัติการยืมของตัวเองอัตโนมัติ ไม่ต้องพิมพ์ค้นหาเอง
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }

    const loadOwnRequests = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setLoggedIn(false);
        setLoading(false);
        return;
      }

      setLoggedIn(true);
      try {
        const { data, error } = await supabase
          .from('requests')
          .select('*, equipment ( title )')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        setRequests(data || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadOwnRequests();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <span className="!inline-flex !items-center !gap-1.5 !px-2.5 !py-1 !bg-cyan-100 dark:!bg-cyan-500/10 !text-cyan-700 dark:!text-cyan-400 !border !border-cyan-200 dark:!border-cyan-500/20 !rounded-md !text-[10px] !font-bold !tracking-widest !uppercase"><span className="!w-1.5 !h-1.5 !rounded-full !bg-cyan-500"></span> {t('approved') || (locale === 'en' ? 'Approved' : 'อนุมัติแล้ว')}</span>;
      case 'PENDING':
        return <span className="!inline-flex !items-center !gap-1.5 !px-2.5 !py-1 !bg-amber-100 dark:!bg-amber-500/10 !text-amber-700 dark:!text-amber-400 !border !border-amber-200 dark:!border-amber-500/20 !rounded-md !text-[10px] !font-bold !tracking-widest !uppercase"><span className="!w-1.5 !h-1.5 !rounded-full !bg-amber-500 !animate-pulse"></span> {t('pending') || (locale === 'en' ? 'Pending' : 'รออนุมัติ')}</span>;
      case 'REJECTED':
        return <span className="!inline-flex !items-center !gap-1.5 !px-2.5 !py-1 !bg-red-100 dark:!bg-red-500/10 !text-red-700 dark:!text-red-400 !border !border-red-200 dark:!border-red-500/20 !rounded-md !text-[10px] !font-bold !tracking-widest !uppercase"><span className="!w-1.5 !h-1.5 !rounded-full !bg-red-500"></span> {t('rejected') || (locale === 'en' ? 'Rejected' : 'ไม่อนุมัติ')}</span>;
      case 'RETURNED':
        return <span className="!inline-flex !items-center !gap-1.5 !px-2.5 !py-1 !bg-slate-200 dark:!bg-slate-700/50 !text-slate-600 dark:!text-slate-400 !border !border-slate-300 dark:!border-slate-600/50 !rounded-md !text-[10px] !font-bold !tracking-widest !uppercase"><span className="!w-1.5 !h-1.5 !rounded-full !bg-slate-400"></span> {t('returned') || (locale === 'en' ? 'Returned' : 'คืนแล้ว')}</span>;
      default: return null;
    }
  };

  return (
    <div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913] !flex !justify-center !pb-32 !font-sans !transition-colors !duration-300">
      <div className="!w-full !max-w-[1280px] !px-6 md:!px-8 !flex !flex-col !gap-8 !relative !z-10" style={{ paddingTop: '4rem' }}>

        <div className="!flex !flex-col !text-left !mb-2">
          <h1 className="!text-3xl md:!text-4xl !font-extrabold !text-slate-900 dark:!text-white !tracking-tight !mb-2">
            {t('title') || (locale === 'en' ? 'Track Status' : 'ติดตามสถานะ')}
          </h1>
          <p className="!text-slate-500 dark:!text-slate-400 !text-sm md:!text-base">
            {locale === 'en' ? 'Your own borrow requests and their status.' : 'ประวัติและสถานะคำขอยืมอุปกรณ์ของคุณ'}
          </p>
        </div>

        {loading ? (
          <div className="!w-full !bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !flex !flex-col !items-center !justify-center !text-center !p-12">
            <div className="!w-8 !h-8 !border-[3px] !border-slate-200 dark:!border-slate-800 !border-t-blue-600 !rounded-full !animate-spin"></div>
          </div>
        ) : loggedIn === false ? (
          <div className="!w-full !bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !flex !flex-col !items-center !justify-center !text-center !p-12 !gap-4">
            <p className="!text-slate-500 !text-sm">
              {locale === 'en' ? 'Please log in to see your borrow status.' : 'กรุณาเข้าสู่ระบบเพื่อดูสถานะการยืมของคุณ'}
            </p>
            <Link href={`/${locale}/login`} className="!px-6 !py-2.5 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-xl !font-bold !text-sm !transition-all">
              {locale === 'en' ? 'Log In' : 'เข้าสู่ระบบ'}
            </Link>
          </div>
        ) : requests.length === 0 ? (
          <div className="!w-full !bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !flex !flex-col !items-center !justify-center !text-center !p-12">
            <h3 className="!text-xl !font-bold !text-slate-800 dark:!text-white !mb-2 !uppercase">{t('emptyTitle')}</h3>
            <p className="!text-slate-500 !text-sm">{locale === 'en' ? "You haven't submitted any borrow requests yet." : 'คุณยังไม่มีประวัติการยื่นคำขอยืมอุปกรณ์'}</p>
          </div>
        ) : (
          <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !overflow-hidden">
            <div className="!overflow-x-auto">
              <table className="!w-full !text-left !border-collapse !whitespace-nowrap">
                <thead>
                  <tr className="!bg-slate-50 dark:!bg-[#0b101e] !border-b !border-slate-200 dark:!border-slate-800">
                    <th className="!px-6 !py-5 !text-[11px] !font-bold !text-slate-500 !uppercase">{t('refId')}</th>
                    <th className="!px-6 !py-5 !text-[11px] !font-bold !text-slate-500 !uppercase">{t('equipment')}</th>
                    <th className="!px-6 !py-5 !text-[11px] !font-bold !text-slate-500 !uppercase">{t('borrowDate')}</th>
                    <th className="!px-6 !py-5 !text-[11px] !font-bold !text-slate-500 !uppercase !text-right">{t('status')}</th>
                  </tr>
                </thead>
                <tbody className="!divide-y !divide-slate-100 dark:!divide-slate-800/50">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:!bg-slate-50/80 dark:hover:!bg-slate-800/30">
                      <td className="!px-6 !py-4">
                        <button
                          onClick={() => setSelectedTicket(req)}
                          className="!px-3 !py-1.5 !bg-blue-50 dark:!bg-blue-500/10 !text-blue-600 dark:!text-[#00d9ff] !rounded-lg !border !border-blue-100 dark:!border-blue-500/20 !text-xs !font-bold"
                        >
                          {t('viewTicket') || 'ดูตั๋ว QR'}
                        </button>
                      </td>
                      <td className="!px-6 !py-4">
                        <span className="!font-bold !text-slate-800 dark:!text-white !text-sm">{req.equipment?.title || 'Unknown'}</span>
                      </td>
                      <td className="!px-6 !py-4">
                        <span className="!text-sm !text-slate-600 dark:!text-slate-300">
                          {new Date(req.borrow_date).toLocaleDateString()} - {new Date(req.return_date).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="!px-6 !py-4 !text-right">
                        {getStatusBadge(req.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* 🎟️ TICKET / QR CODE MODAL */}
      {selectedTicket && (
        <div className="!fixed !inset-0 !z-50 !flex !items-center !justify-center !p-4 !bg-slate-900/60 dark:!bg-black/80 !backdrop-blur-sm">
          <div className="!bg-white dark:!bg-[#15192b] !rounded-3xl !w-full !max-w-sm !shadow-2xl !flex !flex-col !overflow-hidden !border !border-slate-200 dark:!border-slate-700">
            <div className="!px-6 !py-4 !border-b !border-slate-100 dark:!border-slate-800 !bg-slate-50 dark:!bg-[#0b101e] !flex !justify-between !items-center">
              <h3 className="!text-xs !font-bold !text-slate-500">{t('ticketTitle')}</h3>
              <button onClick={() => setSelectedTicket(null)} className="!text-slate-400 !bg-white dark:!bg-transparent !border !border-slate-200 dark:!border-slate-700 !rounded-full !w-8 !h-8 !flex !items-center !justify-center">X</button>
            </div>

            <div className="!p-8 !flex !flex-col !items-center">
              <div className="!mb-6">{getStatusBadge(selectedTicket.status)}</div>

              {/* 🟢 โชว์ QR Code ของจริง */}
              <div className="!bg-white !border-2 !border-slate-100 dark:!border-slate-700 !rounded-2xl !p-3 !mb-6 !relative">
                <QRCode value={`${baseUrl}/${locale}/return?id=${selectedTicket.id}`} size={150} level="H" />
                {selectedTicket.status !== 'APPROVED' && (
                  <div className="!absolute !inset-0 !bg-white/90 dark:!bg-slate-900/90 !flex !items-center !justify-center !p-4">
                    <p className="!text-xs !font-bold !text-slate-800 dark:!text-white !text-center">{t('qrPending')}</p>
                  </div>
                )}
              </div>
              <p className="!text-xs !text-slate-500 dark:!text-slate-400 !mb-2 !text-center">
                {locale === 'en' ? 'Scan with your phone camera to open the return page' : 'สแกนด้วยกล้องมือถือเพื่อเปิดหน้าคืนอุปกรณ์'}
              </p>

              {/* 🟢 โชว์รหัสอ้างอิงเป็นตัวหนังสือด้วย เผื่อสแกนไม่ได้ จะได้ก๊อปไปวางในหน้าคืนเองได้ */}
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(selectedTicket.id);
                  alert(locale === 'en' ? 'Reference ID copied!' : 'คัดลอกรหัสอ้างอิงแล้ว!');
                }}
                className="!w-full !mb-6 !flex !items-center !justify-between !gap-2 !bg-slate-50 dark:!bg-[#0b101e] !border !border-dashed !border-slate-300 dark:!border-slate-700 !rounded-lg !px-3 !py-2 hover:!border-blue-500 !transition-colors"
              >
                <span className="!font-mono !text-[11px] !text-slate-600 dark:!text-slate-300 !truncate">{selectedTicket.id}</span>
                <span className="!text-[10px] !font-bold !text-blue-600 dark:!text-[#00d9ff] !shrink-0">{locale === 'en' ? 'Copy' : 'คัดลอก'}</span>
              </button>

              <div className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !rounded-xl !p-5 !border !border-slate-100 dark:!border-slate-800 !flex !flex-col !gap-3">
                <div className="!flex !justify-between !text-sm"><span className="!text-slate-500">{t('borrower')}</span><span className="!font-bold dark:!text-white">{selectedTicket.borrower_name}</span></div>
                <div className="!flex !justify-between !text-sm"><span className="!text-slate-500">{t('equipName')}</span><span className="!font-bold dark:!text-white !truncate">{selectedTicket.equipment?.title}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
