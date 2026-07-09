'use client';

import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { createBrowserClient } from '@supabase/ssr';
import { ClipboardList, Check, X as XIcon } from 'lucide-react';

type RequestRow = {
  id: string;
  borrower_name: string;
  borrower_email: string | null;
  department: string;
  borrow_date: string;
  return_date: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED';
  equipment: { title: string } | null;
};

const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'RETURNED'] as const;

export default function AdminRequestsPage() {
  const locale = useLocale();
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('PENDING');
  const [actingId, setActingId] = useState<string | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const fetchRequests = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('requests')
      .select('*, equipment ( title )')
      .order('created_at', { ascending: false });

    if (error) {
      console.error(error);
      alert('ดึงข้อมูลคำขอล้มเหลว: ' + error.message);
    } else {
      setRequests((data as unknown as RequestRow[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const filteredRequests = filter === 'ALL' ? requests : requests.filter((r) => r.status === filter);

  const handleDecision = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    let reason = '';
    if (status === 'REJECTED') {
      reason = window.prompt(locale === 'en' ? 'Reason for rejection?' : 'ระบุเหตุผลที่ปฏิเสธคำขอนี้') || '';
      if (reason === null) return;
    } else if (!window.confirm(locale === 'en' ? 'Approve this request?' : 'ยืนยันอนุมัติคำขอนี้?')) {
      return;
    }

    setActingId(id);
    try {
      const res = await fetch('/api/admin/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');

      await fetchRequests();
    } catch (err: any) {
      alert(`เกิดข้อผิดพลาด: ${err.message}`);
    } finally {
      setActingId(null);
    }
  };

  const getStatusBadge = (status: RequestRow['status']) => {
    const map: Record<RequestRow['status'], string> = {
      PENDING: '!bg-amber-100 !text-amber-700 !border-amber-200 dark:!bg-amber-500/10 dark:!text-amber-400 dark:!border-amber-500/20',
      APPROVED: '!bg-cyan-100 !text-cyan-700 !border-cyan-200 dark:!bg-cyan-500/10 dark:!text-cyan-400 dark:!border-cyan-500/20',
      REJECTED: '!bg-red-100 !text-red-700 !border-red-200 dark:!bg-red-500/10 dark:!text-red-400 dark:!border-red-500/20',
      RETURNED: '!bg-slate-200 !text-slate-600 !border-slate-300 dark:!bg-slate-700/50 dark:!text-slate-400 dark:!border-slate-600/50',
    };
    const label: Record<RequestRow['status'], string> = {
      PENDING: 'รออนุมัติ',
      APPROVED: 'อนุมัติแล้ว',
      REJECTED: 'ไม่อนุมัติ',
      RETURNED: 'คืนแล้ว',
    };
    return (
      <span className={`!px-2.5 !py-1 !text-[10px] !font-bold !uppercase !rounded-md !border ${map[status]}`}>
        {label[status]}
      </span>
    );
  };

  return (
    <div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913] !pb-24 !pt-24 !px-6 !font-sans">
      <div className="!max-w-[1200px] !mx-auto !flex !flex-col !gap-8">

        <div className="!flex !flex-col sm:!flex-row !justify-between !items-start sm:!items-center !gap-4 !bg-white dark:!bg-[#15192b] !p-6 !rounded-3xl !border !border-slate-200 dark:!border-white/5 !shadow-sm">
          <div>
            <h1 className="!text-2xl !font-black !text-slate-900 dark:!text-white !flex !items-center !gap-3">
              <ClipboardList className="!text-blue-500" />
              Admin: คำขอยืมอุปกรณ์
            </h1>
            <p className="!text-sm !text-slate-500 dark:!text-slate-400 !mt-1">ตรวจสอบและอนุมัติ/ปฏิเสธคำขอยืมอุปกรณ์</p>
          </div>
        </div>

        <div className="!w-full !overflow-x-auto !pb-2 no-scrollbar">
          <div className="!inline-flex !items-center !gap-2 !p-1.5 !bg-white dark:!bg-[#15192b] !rounded-xl !border !border-slate-200 dark:!border-slate-800/80 !shadow-sm">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`!px-5 !py-2 !rounded-lg !font-bold !text-xs !tracking-wider !whitespace-nowrap !transition-all !duration-200 ${
                  filter === f
                    ? '!bg-blue-600 !text-white !shadow-md'
                    : '!bg-transparent !text-slate-500 dark:!text-slate-400 hover:!bg-slate-50 dark:hover:!bg-slate-800 hover:!text-slate-900 dark:hover:!text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !overflow-x-auto !shadow-sm">
          {loading ? (
            <div className="!p-12 !text-center !text-slate-500 !font-bold animate-pulse">กำลังโหลดข้อมูล...</div>
          ) : (
            <table className="!w-full !text-left !border-collapse !whitespace-nowrap">
              <thead>
                <tr className="!bg-slate-50 dark:!bg-[#0b101e] !border-b !border-slate-200 dark:!border-slate-800">
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">ผู้ยืม</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">อุปกรณ์</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">แผนก</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">วันที่ยืม - คืน</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">สถานะ</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase !text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="!divide-y !divide-slate-100 dark:!divide-slate-800/50">
                {filteredRequests.length === 0 ? (
                  <tr><td colSpan={6} className="!p-8 !text-center !text-slate-500">ไม่มีคำขอในหมวดนี้</td></tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr key={req.id} className="hover:!bg-slate-50 dark:hover:!bg-slate-800/30 !transition-colors">
                      <td className="!px-6 !py-3">
                        <div className="!font-bold !text-slate-800 dark:!text-white">{req.borrower_name}</div>
                        <div className="!text-xs !text-slate-500">{req.borrower_email || '-'}</div>
                      </td>
                      <td className="!px-6 !py-3 !text-sm !text-slate-700 dark:!text-slate-300">{req.equipment?.title || 'Unknown'}</td>
                      <td className="!px-6 !py-3 !text-sm !text-slate-600 dark:!text-slate-400">{req.department}</td>
                      <td className="!px-6 !py-3 !text-sm !text-slate-600 dark:!text-slate-400">
                        {new Date(req.borrow_date).toLocaleDateString('th-TH')} - {new Date(req.return_date).toLocaleDateString('th-TH')}
                      </td>
                      <td className="!px-6 !py-3">{getStatusBadge(req.status)}</td>
                      <td className="!px-6 !py-3 !text-right">
                        {req.status === 'PENDING' ? (
                          <div className="!flex !items-center !justify-end !gap-2">
                            <button
                              disabled={actingId === req.id}
                              onClick={() => handleDecision(req.id, 'APPROVED')}
                              className="!p-2 !text-cyan-600 hover:!text-white hover:!bg-cyan-600 !bg-cyan-100 dark:!bg-cyan-500/10 !rounded-lg !transition-colors disabled:!opacity-50"
                              title="อนุมัติ"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              disabled={actingId === req.id}
                              onClick={() => handleDecision(req.id, 'REJECTED')}
                              className="!p-2 !text-red-600 hover:!text-white hover:!bg-red-600 !bg-red-100 dark:!bg-red-500/10 !rounded-lg !transition-colors disabled:!opacity-50"
                              title="ปฏิเสธ"
                            >
                              <XIcon size={16} />
                            </button>
                          </div>
                        ) : (
                          <span className="!text-xs !text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
