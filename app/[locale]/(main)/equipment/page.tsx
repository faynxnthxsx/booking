'use client';

import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import QRCode from 'react-qr-code';
import { createBrowserClient } from '@supabase/ssr';

interface Equipment {
  id: string;
  title: string;       
  description: string;
  status: string;
  image?: string;      
  category: string;    
}

export default function EquipmentPage() {
  const locale = useLocale();
  const t = useTranslations('equipment');
  const tNav = useTranslations('nav');

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [error, setError] = useState('');

  const [selectedQRItem, setSelectedQRItem] = useState<Equipment | null>(null);
  const [baseUrl, setBaseUrl] = useState('');

  // 🟢 สร้าง Supabase Client ให้พร้อมใช้งาน
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }

    const fetchEquipment = async () => {
      try {
        setLoading(true);
        
        // 🟢 เปลี่ยนจาก /api/equipment เป็นการดึงข้อมูลจาก Supabase ตรงๆ!
        const { data, error: dbError } = await supabase
          .from('equipment')
          .select('*')
          .order('created_at', { ascending: false }); // เรียงของใหม่ขึ้นก่อน

        if (dbError) throw new Error(dbError.message);
        
        if (data) {
          const formattedData = data.map((item: any) => ({
            id: item.id,
            title: item.name || item.title, // รองรับเผื่อตั้งชื่อ Column ต่างกัน
            description: item.description,
            status: item.status || 'AVAILABLE', // ตั้งค่า Default ให้ถ้าไม่มี
            image: item.image_url || item.image, 
            category: item.category || 'GENERAL'
          }));
          setEquipment(formattedData);
        }

      } catch (err: any) {
        console.error('Error fetching equipment:', err);
        setError(locale === 'en' ? `Database error: ${err.message}` : 'เกิดข้อผิดพลาดในการดึงข้อมูลจากฐานข้อมูล');
      } finally {
        setLoading(false);
      }
    };

    fetchEquipment();
  }, [locale]);

  const filteredEquipment =
    Array.isArray(equipment) && filter === 'ALL'
      ? equipment
      : Array.isArray(equipment)
      ? equipment.filter((e) => e.status === filter)
      : [];

  const safeT = (key: string, fallback: string) => {
    try {
      return t(key) || fallback;
    } catch {
      return fallback;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'AVAILABLE':
        return <span className="!px-2 !py-1 !bg-cyan-100 !text-cyan-700 dark:!bg-cyan-500/20 dark:!text-cyan-400 !border !border-cyan-200 dark:!border-cyan-500/30 !rounded !text-[10px] !font-bold !tracking-wider !uppercase">{safeT('available', 'Available')}</span>;
      case 'BROKEN':
        return <span className="!px-2 !py-1 !bg-red-100 !text-red-700 dark:!bg-red-500/20 dark:!text-red-400 !border !border-red-200 dark:!border-red-500/30 !rounded !text-[10px] !font-bold !tracking-wider !uppercase">{safeT('broken', 'Broken')}</span>;
      case 'MAINTENANCE':
        return <span className="!px-2 !py-1 !bg-amber-100 !text-amber-700 dark:!bg-amber-500/20 dark:!text-amber-400 !border !border-amber-200 dark:!border-amber-500/30 !rounded !text-[10px] !font-bold !tracking-wider !uppercase">{safeT('maintenance', 'Maintenance')}</span>;
      default:
        return <span className="!px-2 !py-1 !bg-slate-100 !text-slate-700 dark:!bg-slate-800 dark:!text-slate-400 !border !border-slate-200 dark:!border-slate-700 !rounded !text-[10px] !font-bold !tracking-wider !uppercase">{status}</span>;
    }
  };

  return (
    <div className="!w-full !min-h-[calc(100vh-80px)] !bg-slate-50 dark:!bg-[#060913] !flex !justify-center !pb-24 !font-sans !transition-colors !duration-500">
      <div className="!w-full !max-w-[1280px] !px-6 !flex !flex-col !gap-8 !relative !z-10" style={{ paddingTop: '4rem' }}>
        
        <div className="!flex !flex-col sm:!flex-row !justify-between !items-start sm:!items-center !w-full !gap-6">
          <div className="!flex !flex-col">
            <h1 className="!text-3xl md:!text-4xl !font-extrabold !text-slate-900 dark:!text-white !tracking-tight">
              {safeT('title', 'Equipment List')}
            </h1>
            <p className="!text-slate-500 dark:!text-slate-400 !text-sm !mt-1 !font-bold !uppercase !tracking-widest">
              {equipment.length} {safeT('totalAssets', 'Items Available')}
            </p>
          </div>
          
          <Link
            href={`/${locale}/request`}
            className="!flex !items-center !justify-center !gap-2 !px-6 !py-3.5 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-xl !font-bold !transition-all !shadow-lg hover:!-translate-y-0.5 !active:!scale-95 !whitespace-nowrap"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            {tNav('request') || 'Request'}
          </Link>
        </div>

        {error && (
          <div className="!bg-red-50 dark:!bg-red-500/10 !border-l-4 !border-red-500 !text-red-600 dark:!text-red-400 !p-4 !rounded-md !text-sm !font-medium">
            {error}
          </div>
        )}

        <div className="!w-full !overflow-x-auto !pb-2 no-scrollbar">
          <div className="!inline-flex !items-center !gap-2 !p-1.5 !bg-white dark:!bg-[#15192b] !rounded-xl !border !border-slate-200 dark:!border-slate-800/80 !shadow-sm">
            {['ALL', 'AVAILABLE', 'BROKEN', 'MAINTENANCE'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`!px-5 !py-2 !rounded-lg !font-bold !text-xs !tracking-wider !whitespace-nowrap !transition-all !duration-200 ${
                  filter === status 
                    ? '!bg-blue-600 !text-white !shadow-md' 
                    : '!bg-transparent !text-slate-500 dark:!text-slate-400 hover:!bg-slate-50 dark:hover:!bg-slate-800 hover:!text-slate-900 dark:hover:!text-white'
                }`}
              >
                {status === 'AVAILABLE' ? safeT('available', 'Available') : 
                 status === 'BROKEN' ? safeT('broken', 'Broken') : 
                 status === 'MAINTENANCE' ? safeT('maintenance', 'Maintenance') : 
                 safeT('all', 'All')}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="!flex !flex-col !items-center !justify-center !py-32">
            <div className="!w-10 !h-10 !border-[3px] !border-slate-200 dark:!border-slate-800 !border-t-blue-600 dark:!border-t-[#00d9ff] !rounded-full !animate-spin !mb-4"></div>
            <span className="!text-slate-400 dark:!text-slate-500 !text-[10px] !font-black !uppercase !tracking-[0.2em]">Synchronizing Database...</span>
          </div>
        ) : filteredEquipment.length === 0 ? (
          <div className="!w-full !bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800/50 !rounded-3xl !shadow-sm !flex !flex-col !items-center !justify-center !min-h-[400px] !p-8">
            <h3 className="!text-xl !font-black !text-slate-800 dark:!text-white !mb-2 !tracking-tight !uppercase">{safeT('notFoundTitle', 'No Assets Found')}</h3>
            <p className="!text-slate-500 dark:!text-slate-400 !text-sm !text-center !max-w-xs">{safeT('notFoundDesc', 'ไม่มีอุปกรณ์ในระบบ')}</p>
          </div>
        ) : (
          <div className="!grid !grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-4 !gap-8">
            {filteredEquipment.map((item) => (
              <div key={item.id} className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800/80 !rounded-3xl !overflow-hidden hover:!shadow-2xl hover:!-translate-y-2 !transition-all !duration-500 !flex !flex-col group">
                
                <div className="!w-full !h-52 !bg-slate-100 dark:!bg-[#0b101e] !relative !flex !items-center !justify-center !overflow-hidden">
                  {item.image ? (
                    <img 
                      src={item.image} 
                      alt={item.title} 
                      className="!w-full !h-full !object-cover group-hover:!scale-110 !transition-transform !duration-700 !absolute !inset-0 !z-10" 
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="!flex !flex-col !items-center !gap-2 !text-slate-300 dark:!text-slate-700 !z-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                    </div>
                  )}
                  <div className={`!absolute !top-0 !left-0 !w-full !h-1.5 !z-20 ${item.status === 'AVAILABLE' ? '!bg-cyan-500' : item.status === 'BROKEN' ? '!bg-red-500' : '!bg-amber-500'}`}></div>
                </div>

                <div className="!p-6 !flex-1 !flex !flex-col">
                  <div className="!flex !justify-between !items-center !mb-4">
                    <span className="!text-[10px] !font-black !text-blue-600 dark:!text-[#00d9ff] !uppercase !tracking-widest !bg-blue-50 dark:!bg-[#00d9ff]/10 !px-2.5 !py-1 !rounded-md">
                      {item.category}
                    </span>
                    {getStatusBadge(item.status)}
                  </div>
                  
                  <h3 className="!text-lg !font-black !text-slate-800 dark:!text-white !mb-2 line-clamp-1">{item.title}</h3>
                  <p className="!text-slate-500 dark:!text-slate-400 !text-sm !leading-relaxed line-clamp-2 !flex-1 !mb-6">
                    {item.description || safeT('noDesc', 'ไม่มีคำอธิบาย')}
                  </p>

                  {/* 🟢 ปุ่ม Action: โชว์เฉพาะตอนของ AVAILABLE */}
                  {item.status === 'AVAILABLE' ? (
                    <div className="!flex !gap-2 !w-full">
                      <Link
                        href={`/${locale}/request?equipmentId=${item.id}`}
                        className="!flex-1 !py-3 !bg-slate-900 dark:!bg-white !text-white dark:!text-slate-900 !rounded-xl !font-black !text-[11px] !uppercase !tracking-widest hover:!bg-blue-600 dark:hover:!bg-blue-500 hover:!text-white !transition-all !duration-300 !text-center !shadow-lg flex items-center justify-center"
                      >
                        {safeT('borrowBtn', 'ยืมอุปกรณ์')}
                      </Link>
                      <button 
                        onClick={() => setSelectedQRItem(item)}
                        className="!px-4 !bg-white dark:!bg-[#0b101e] !text-slate-700 dark:!text-slate-300 !border !border-slate-200 dark:!border-slate-700 !rounded-xl !transition-all hover:!border-blue-500 dark:hover:!border-blue-400 hover:!text-blue-600 dark:hover:!text-blue-400 !flex !items-center !justify-center"
                        title="แสดง QR Code"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><path d="M8 12h8"></path><path d="M12 8v8"></path></svg>
                      </button>
                    </div>
                  ) : (
                    <div className="!w-full !py-3 !bg-slate-100 dark:!bg-slate-800 !text-slate-400 dark:!text-slate-500 !rounded-xl !font-black !text-[11px] !uppercase !tracking-widest !text-center !cursor-not-allowed">
                      {safeT('notAvailable', 'ไม่พร้อมให้บริการ')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 🟢 Modal โชว์ QR Code ประจำตัวอุปกรณ์ */}
      {selectedQRItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm transition-all duration-300">
          <div className="bg-white dark:bg-[#15192b] p-8 rounded-3xl w-full max-w-sm shadow-2xl relative flex flex-col items-center">
            <button 
              onClick={() => setSelectedQRItem(null)}
              className="absolute -top-4 -right-4 bg-slate-100 hover:bg-red-500 text-slate-500 hover:text-white w-10 h-10 rounded-full flex items-center justify-center shadow-lg font-bold border-2 border-white dark:border-[#15192b] transition-colors z-10"
            >
              X
            </button>
            
            <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2 text-center line-clamp-1">
              {selectedQRItem.title}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 text-center">
              สแกนด้วยกล้องมือถือหรือแอป Line เพื่อทำการยืม
            </p>
            
            <div className="bg-white p-4 rounded-2xl border-4 border-slate-100 dark:border-slate-800 shadow-inner">
              <QRCode 
                value={`${baseUrl}/${locale}/request?equipmentId=${selectedQRItem.id}`} 
                size={200}
                level="H" 
              />
            </div>
            
            <button 
              onClick={() => {
                navigator.clipboard.writeText(`${baseUrl}/${locale}/request?equipmentId=${selectedQRItem.id}`);
                alert('ก๊อปปี้ลิงก์สำหรับยืมเรียบร้อยแล้ว!');
              }}
              className="mt-6 px-6 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              คัดลอกลิงก์
            </button>
          </div>
        </div>
      )}

    </div>
  );
}