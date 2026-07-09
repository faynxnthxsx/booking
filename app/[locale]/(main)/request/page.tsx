'use client';

import { useState, useEffect, Suspense } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useTranslations, useLocale } from 'next-intl';
import { useSearchParams, useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { ChevronDown } from 'lucide-react';
import BorrowReturnTabs from '../../components/BorrowReturnTabs';

const MAX_BORROW_DAYS = 7;

function RequestFormContent() {
  const locale = useLocale();
  const t = useTranslations('request');
  const tEq = useTranslations('equipment');
  const searchParams = useSearchParams();
  const router = useRouter();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [realEquipment, setRealEquipment] = useState<any[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [formData, setFormData] = useState({ 
    name: '', department: '', categoryId: '', equipmentId: '', equipmentName: '', 
    startDate: null as Date | null, 
    endDate: null as Date | null, 
  });

  useEffect(() => {
    const initData = async () => {
      try {
        // 1. ดึงข้อมูล User (ใส่ try-catch แยกไว้เผื่อ Auth มีปัญหาจะได้ไม่พาพังทั้งหน้า)
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const fallbackName = session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || '';
            const fallbackDept = session.user.user_metadata?.department || 'IT Infrastructure';
            setFormData(prev => ({ ...prev, name: fallbackName, department: fallbackDept }));
          }
        } catch (authErr) {
          console.warn("Auth info fetch warning:", authErr);
        }

        // 1.5 ดึงรายชื่อแผนก ให้เลือกจาก dropdown แทนการพิมพ์เอง
        try {
          const { data: deptData } = await supabase.from('departments').select('id, name').order('name');
          if (deptData) setDepartments(deptData);
        } catch (deptErr) {
          console.warn("Departments fetch warning:", deptErr);
        }

        // 2. ดึงข้อมูล Equipment (เอา .order() ออกไปก่อน เพื่อตัดปัญหาชื่อคอลัมน์ไม่ตรง)
        const { data: eqData, error: eqError } = await supabase
          .from('equipment')
          .select('*');

        if (eqError) {
          console.error("Supabase Error Details:", eqError);
          throw new Error(eqError.message);
        }
        
        if (eqData) {
          const formattedEq = eqData.map((item: any) => ({
            ...item,
            // รองรับทั้งคอลัมน์ที่ชื่อ name หรือ title
            title: item.title || item.name || 'Unnamed Equipment', 
          }));
          setRealEquipment(formattedEq);

          // 3. Auto-fill จาก URL
          const urlEqId = searchParams.get('equipmentId');
          if (urlEqId) {
            const selected = formattedEq.find((e: any) => e.id === urlEqId);
            if (selected && selected.status === 'AVAILABLE') {
              setFormData(prev => ({
                ...prev, 
                equipmentId: selected.id, 
                equipmentName: selected.title, 
                categoryId: selected.category || 'General'
              }));
            } else if (selected && selected.status !== 'AVAILABLE') {
               alert(locale === 'en' ? 'This item is not available right now.' : 'อุปกรณ์นี้ไม่พร้อมให้ยืมในขณะนี้');
            }
          }
        }
      } catch (err: any) {
        console.error('Failed to initialize data. Error Message:', err.message || err);
      }
    };

    initData();
  }, [searchParams, locale]);

  const calculateDays = () => {
    if (!formData.startDate || !formData.endDate) return 0;
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    const diffTime = end.getTime() - start.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const borrowDays = calculateDays();
  const isDateInvalid = borrowDays <= 0; 
  const isOverLimit = borrowDays > MAX_BORROW_DAYS && !isDateInvalid;
  
  const isReadyToSubmit = formData.equipmentId && formData.name.trim() !== '' && formData.department.trim() !== '' && formData.startDate && formData.endDate && !isOverLimit && !isDateInvalid;

  const handleSelectEquipment = (eq: any) => {
    if (eq.status !== 'AVAILABLE') return;
    setFormData({ ...formData, equipmentId: eq.id, equipmentName: eq.title, categoryId: eq.category || 'General' });
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReadyToSubmit) return;
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('User not logged in');

      const start = formData.startDate!;
      const end = formData.endDate!;
      const bDate = new Date(start.getTime() - (start.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
      const rDate = new Date(end.getTime() - (end.getTimezoneOffset() * 60000)).toISOString().split('T')[0];

      const { error } = await supabase
        .from('requests')
        .insert([{
          user_id: session.user.id,
          equipment_id: formData.equipmentId,
          borrower_name: formData.name,
          borrower_email: session.user.email,
          department: formData.department,
          borrow_date: bDate,
          return_date: rDate,
          status: 'PENDING'
        }]);

      if (error) throw error;

      alert(locale === 'en' ? 'Request submitted successfully!' : 'ส่งคำขอยืมสำเร็จ! รอแอดมินอนุมัตินะครับ');
      router.push(`/${locale}`);

    } catch (err: any) {
      console.error('Submit Error:', err);
      alert(locale === 'en' ? `Error: ${err.message}` : `เกิดข้อผิดพลาด: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        .react-datepicker-wrapper { width: 100%; display: block; }
        .react-datepicker { font-family: inherit; border: 1px solid #cbd5e1 !important; border-radius: 8px !important; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1) !important; background-color: #ffffff !important; }
        .react-datepicker__header { background-color: #f8fafc !important; border-bottom: 1px solid #cbd5e1 !important; border-radius: 8px 8px 0 0 !important; padding-top: 10px !important; }
        .react-datepicker__day--selected { background-color: #2563eb !important; color: white !important; border-radius: 6px !important; font-weight: bold !important; }
        .dark .react-datepicker { background-color: #1e293b !important; border-color: #334155 !important; }
        .dark .react-datepicker__header { background-color: #0f172a !important; border-color: #334155 !important; }
        .dark .react-datepicker__current-month, .dark .react-datepicker__day-name, .dark .react-datepicker__day { color: #cbd5e1 !important; }
        .react-datepicker__day--today { font-weight: 800 !important; }
        .dark .react-datepicker__day--today { color: #38bdf8 !important; }
        .dark .react-datepicker__day--keyboard-selected { background-color: #334155 !important; color: #ffffff !important; }
        .dark .react-datepicker__day:hover { background-color: #334155 !important; color: #ffffff !important; }
        .dark .react-datepicker__day--selected { background-color: #3b82f6 !important; color: #ffffff !important; }
      `}} />

      <div className="w-full max-w-[800px] px-4 md:px-8 flex flex-col gap-8 relative z-10" style={{ paddingTop: '4rem' }}>
        
        <div className="flex flex-col text-left mb-2 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2 transition-colors duration-300">
              {t('title')}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base transition-colors duration-300">
              {locale === 'en' ? `Please fill out the form to request equipment (Maximum borrow limit is ${MAX_BORROW_DAYS} days).` : `กรอกข้อมูลให้ครบถ้วนเพื่อทำการยื่นขอยืมอุปกรณ์จากส่วนกลาง (ระยะเวลายืมสูงสุดไม่เกิน ${MAX_BORROW_DAYS} วัน)`}
            </p>
          </div>
          <BorrowReturnTabs active="borrow" />
        </div>

        <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !p-6 md:!p-8 !shadow-sm transition-colors duration-300">
          <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('borrowerName')} <span className="text-red-500">*</span></label>
                <input type="text" required placeholder={locale === 'en' ? 'Enter your name' : 'ระบุชื่อผู้ยืม'} value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} 
                  className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !px-4 !py-3 !border !border-slate-200 dark:!border-slate-700 !rounded-lg focus:!bg-white dark:focus:!bg-[#15192b] focus:!border-blue-500 dark:focus:!border-blue-500 focus:!ring-2 focus:!ring-blue-500/20 !outline-none !transition-all text-slate-800 dark:text-white placeholder:!text-slate-400 dark:placeholder:!text-slate-500 !text-sm" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('department')} <span className="text-red-500">*</span></label>
                {departments.length > 0 ? (
                  <div className="!relative">
                    <select required value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})}
                      className="!w-full !appearance-none !bg-slate-50 dark:!bg-[#0b101e] !pl-4 !pr-10 !py-3 !border !border-slate-200 dark:!border-slate-700 !rounded-lg focus:!bg-white dark:focus:!bg-[#15192b] focus:!border-blue-500 dark:focus:!border-blue-500 focus:!ring-2 focus:!ring-blue-500/20 !outline-none !transition-all text-slate-800 dark:text-white !text-sm !cursor-pointer">
                      <option value="" disabled>{locale === 'en' ? 'Select department...' : 'เลือกแผนก...'}</option>
                      {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                    </select>
                    <ChevronDown size={16} className="!pointer-events-none !absolute !right-3 !top-1/2 !-translate-y-1/2 !text-slate-400" />
                  </div>
                ) : (
                  <input type="text" required placeholder={locale === 'en' ? 'e.g., IT, Marketing' : 'เช่น IT, Marketing'} value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})}
                    className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !px-4 !py-3 !border !border-slate-200 dark:!border-slate-700 !rounded-lg focus:!bg-white dark:focus:!bg-[#15192b] focus:!border-blue-500 dark:focus:!border-blue-500 focus:!ring-2 focus:!ring-blue-500/20 !outline-none !transition-all text-slate-800 dark:text-white placeholder:!text-slate-400 dark:placeholder:!text-slate-500 !text-sm" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 mt-2">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('category')}</label>
                <input type="text" readOnly placeholder={locale === 'en' ? 'Auto-filled data' : 'ระบบจะดึงข้อมูลอัตโนมัติ'} value={formData.categoryId} 
                  className="!w-full !bg-slate-100 dark:!bg-slate-800/50 !px-4 !py-3 !border !border-slate-200 dark:!border-slate-700/50 !text-slate-500 dark:!text-slate-400 !rounded-lg !cursor-not-allowed !outline-none !text-sm font-bold" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('equipment')} <span className="text-red-500">*</span></label>
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(true)} 
                  className="!w-full !bg-white dark:!bg-[#0b101e] !px-4 !py-3 !border !border-slate-300 dark:!border-slate-700 hover:!border-blue-500 dark:hover:!border-blue-500 !rounded-lg !flex !justify-between !items-center !transition-all group !text-sm !shadow-sm"
                >
                  <span className={formData.equipmentName ? '!font-bold text-blue-700 dark:text-blue-400 line-clamp-1' : 'text-slate-400 dark:text-slate-500'}>
                    {formData.equipmentName || (locale === 'en' ? 'Click to select equipment...' : 'คลิกเพื่อค้นหาอุปกรณ์...')}
                  </span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors shrink-0 ml-2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 mt-2 relative">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('borrowDate')} <span className="text-red-500">*</span></label>
                <DatePicker
                  selected={formData.startDate}
                  onChange={(date: Date | null) => setFormData({...formData, startDate: date})}
                  dateFormat="dd/MM/yyyy"
                  placeholderText={locale === 'en' ? 'Select Start Date' : 'เลือกวันที่เริ่มต้น'}
                  minDate={new Date()} 
                  required
                  className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !px-4 !py-3 !rounded-lg !border !border-slate-200 dark:!border-slate-700 focus:!bg-white dark:focus:!bg-[#15192b] focus:!border-blue-500 dark:focus:!border-blue-500 focus:!ring-2 focus:!ring-blue-500/20 !outline-none text-slate-800 dark:text-white !transition-all !cursor-pointer placeholder:!text-slate-400 dark:placeholder:!text-slate-500 !text-sm !block"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">{t('returnDate')} <span className="text-red-500">*</span></label>
                <DatePicker
                  selected={formData.endDate}
                  onChange={(date: Date | null) => setFormData({...formData, endDate: date})}
                  dateFormat="dd/MM/yyyy"
                  placeholderText={locale === 'en' ? 'Select End Date' : 'เลือกวันที่สิ้นสุด'}
                  minDate={formData.startDate || new Date()} 
                  required
                  className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !px-4 !py-3 !rounded-lg !border !border-slate-200 dark:!border-slate-700 focus:!bg-white dark:focus:!bg-[#15192b] focus:!border-blue-500 dark:focus:!border-blue-500 focus:!ring-2 focus:!ring-blue-500/20 !outline-none text-slate-800 dark:text-white !transition-all !cursor-pointer placeholder:!text-slate-400 dark:placeholder:!text-slate-500 !text-sm !block"
                />
              </div>
            </div>

            <div className="!bg-slate-50 dark:!bg-[#0b101e] !p-5 !rounded-xl !border !border-slate-100 dark:!border-slate-800/80 !flex !flex-col !gap-3 !mt-4 transition-colors duration-300">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">{locale === 'en' ? 'Request Status:' : 'สถานะคำขอ:'}</span>
                <span className="bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-widest uppercase border border-amber-200 dark:border-amber-500/20">
                  {locale === 'en' ? 'Pending' : 'รอการอนุมัติ'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 text-sm font-medium">{locale === 'en' ? 'Max Borrow Limit:' : 'โควตาวันยืมสูงสุด:'}</span>
                <span className="text-blue-700 dark:text-blue-400 font-bold text-sm bg-blue-50 dark:bg-blue-500/10 px-2.5 py-1 rounded-md border border-blue-100 dark:border-blue-500/20">
                  {formData.equipmentId ? `${MAX_BORROW_DAYS} ${locale === 'en' ? 'Days' : 'วัน'}` : '-'}
                </span>
              </div>
              
              {formData.startDate && formData.endDate && (
                <div className="!pt-3 !mt-2 !border-t !border-slate-200 dark:!border-slate-800">
                  {isDateInvalid ? (
                    <div className="text-red-600 dark:text-red-400 text-sm font-bold flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                      {locale === 'en' ? 'Return date must be after start date!' : 'วันที่คืน ต้องไม่ก่อนวันที่ยืม!'}
                    </div>
                  ) : isOverLimit ? (
                    <div className="text-amber-600 dark:text-amber-400 text-sm font-bold flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                      {locale === 'en' ? `You are borrowing for ${borrowDays} days (Limit: ${MAX_BORROW_DAYS} days)` : `คุณยืม ${borrowDays} วัน (เกินโควตา ${MAX_BORROW_DAYS} วัน)`}
                    </div>
                  ) : (
                    <div className="text-cyan-600 dark:text-cyan-400 text-sm font-bold flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                      {locale === 'en' ? `Borrowing period: ${borrowDays} days (Approved format)` : `ระยะเวลายืม ${borrowDays} วัน (สามารถยืมได้)`}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="!pt-2">
              <button 
                type="submit" 
                disabled={!isReadyToSubmit || loading} 
                className={`!w-full !py-4 !text-sm !font-bold !transition-all !duration-300 !flex !justify-center !items-center !gap-2 !rounded-xl uppercase tracking-widest
                  ${!isReadyToSubmit || loading
                    ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 cursor-not-allowed border border-slate-200 dark:border-slate-800' 
                    : 'bg-blue-600 dark:bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500 hover:shadow-lg hover:-translate-y-0.5'
                  }`}
              >
                {loading ? (
                  'กำลังส่งคำขอ...'
                ) : !isReadyToSubmit ? (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    {locale === 'en' ? 'Please complete all required fields' : 'กรุณากรอกข้อมูลให้ครบและถูกต้อง'}
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                    {t('submit') || 'SEND REQUEST'}
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm transition-all duration-300">
          <div className="!bg-white dark:!bg-[#15192b] !rounded-2xl !w-full !max-w-2xl !shadow-2xl !flex !flex-col !max-h-[85vh] !overflow-hidden border border-slate-200 dark:border-slate-800">
            
            <div className="!px-6 !py-4 !border-b !border-slate-200 dark:!border-slate-800 !bg-slate-50 dark:!bg-[#0b101e] !flex !justify-between !items-center">
              <h3 className="!text-lg !font-black text-slate-800 dark:text-white">
                {locale === 'en' ? 'Select Equipment' : 'เลือกรายการอุปกรณ์'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-white bg-white dark:bg-[#15192b] border border-slate-200 dark:border-slate-700 rounded-full w-8 h-8 flex items-center justify-center transition-colors shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            <div className="!p-4 !overflow-y-auto !flex !flex-col !gap-3 !bg-slate-50/50 dark:!bg-[#060913]/50">
              {realEquipment.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">ไม่พบอุปกรณ์ในระบบ</div>
              ) : (
                realEquipment.map((eq) => (
                  <div key={eq.id} onClick={() => handleSelectEquipment(eq)} 
                    className={`!p-4 !rounded-xl !border !transition-all !flex !justify-between !items-center
                      ${eq.status === 'AVAILABLE' 
                        ? '!border-slate-200 dark:!border-slate-800 !bg-white dark:!bg-[#0b101e] hover:!border-blue-500 dark:hover:!border-blue-500 hover:!shadow-md !cursor-pointer group' 
                        : '!border-slate-200 dark:!border-slate-800/50 !bg-slate-50 dark:!bg-[#15192b]/50 !opacity-60 !cursor-not-allowed'
                      }`}
                  >
                    <div className="!flex !flex-col !gap-1 pr-4">
                      <h4 className={`!text-base !font-bold transition-colors line-clamp-1 ${eq.status === 'AVAILABLE' ? 'text-slate-800 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400' : 'text-slate-500 dark:text-slate-600'}`}>
                        {eq.title}
                      </h4>
                      <p className="!text-xs text-slate-500 dark:text-slate-400 !flex !items-center !gap-2 mt-1">
                        <span className="!font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 !px-2 !py-0.5 !rounded">{eq.category || 'General'}</span>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <span>{locale === 'en' ? 'Max Limit:' : 'โควตายืม:'} <strong className="text-slate-700 dark:text-slate-300">{MAX_BORROW_DAYS} {locale === 'en' ? 'Days' : 'วัน'}</strong></span>
                      </p>
                    </div>

                    <div className="shrink-0">
                      {eq.status === 'AVAILABLE' ? (
                        <span className="!inline-flex !items-center !gap-1.5 !px-2.5 !py-1 !rounded-md !text-[10px] !font-bold !tracking-wider !uppercase bg-cyan-100 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/20">
                          <span className="!w-1.5 !h-1.5 !rounded-full !bg-cyan-500"></span> {tEq('available') || 'AVAILABLE'}
                        </span>
                      ) : (
                        <span className="!inline-flex !items-center !gap-1.5 !px-2.5 !py-1 !rounded-md !text-[10px] !font-bold !tracking-wider !uppercase bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500 border border-slate-300 dark:border-slate-700">
                          <span className="!w-1.5 !h-1.5 !rounded-full !bg-slate-400 dark:bg-slate-600"></span> {tEq('unavailable') || 'UNAVAILABLE'}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            
          </div>
        </div>
      )}
    </>
  );
}

export default function WrappedRequestPage() {
  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#060913] flex justify-center pb-32 font-sans transition-colors duration-300">
      <Suspense fallback={<div className="flex w-full min-h-[50vh] items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div></div>}>
        <RequestFormContent />
      </Suspense>
    </div>
  );
}