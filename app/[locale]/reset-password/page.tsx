'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';

export default function ResetPasswordPage() {
  const locale = useLocale();
  const t = useTranslations('auth');
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);
  // 🟢 ต้องรอเช็คก่อนว่า Supabase แลก recovery token ใน URL เป็น session ได้จริงไหม
  // (ลิงก์หมดอายุ/ถูกใช้ไปแล้ว จะไม่มี session ให้ตั้งรหัสผ่านใหม่)
  const [sessionReady, setSessionReady] = useState<boolean | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setSessionReady(true);
      }
    });

    // เผื่อ event ยิงไปก่อนที่เราจะ subscribe ทัน เช็ค session ตรงๆ อีกรอบ
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSessionReady(true);
      else setTimeout(() => {
        setSessionReady((prev) => prev ?? false);
      }, 2000);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (password !== confirmPassword) {
      setErrorMsg(t('resetMismatch'));
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
    } catch (error: any) {
      console.error('Supabase Error:', error);
      setErrorMsg(error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913] !flex !items-center !justify-center !px-4 !font-sans">
      <div className="!w-full !max-w-[400px] !bg-white dark:!bg-[#15192b] !rounded-[1.5rem] !shadow-2xl !p-8 !border !border-slate-200 dark:!border-slate-800">

        {success ? (
          <div className="!flex !flex-col !items-center !gap-6 !py-4 !text-center">
            <div className="!w-16 !h-16 !rounded-full !bg-cyan-50 dark:!bg-cyan-500/10 !flex !items-center !justify-center">
              <CheckCircle2 className="!w-8 !h-8 !text-cyan-600 dark:!text-cyan-400" />
            </div>
            <div>
              <h1 className="!text-xl !font-black !text-slate-900 dark:!text-white !mb-2">{t('resetSuccessTitle')}</h1>
              <p className="!text-slate-500 dark:!text-slate-400 !text-xs">{t('resetSuccessDesc')}</p>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/${locale}/login`)}
              className="!w-full !py-3 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-lg !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg"
            >
              {t('resetBackToLogin')}
            </button>
          </div>
        ) : sessionReady === false ? (
          <div className="!flex !flex-col !items-center !gap-6 !py-4 !text-center">
            <div className="!mb-2 !p-3 !bg-red-50 dark:!bg-red-500/10 !border-l-4 !border-red-500 !text-red-600 dark:!text-red-400 !text-xs !font-bold !rounded-r-md !w-full">
              {t('resetInvalidLink')}
            </div>
            <button
              type="button"
              onClick={() => router.push(`/${locale}/login`)}
              className="!w-full !py-3 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-lg !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg"
            >
              {t('resetBackToLogin')}
            </button>
          </div>
        ) : (
          <>
            <div className="!text-center !mb-8">
              <h1 className="!text-2xl !font-black !text-slate-900 dark:!text-white !tracking-tight">{t('resetNewPasswordTitle')}</h1>
              <p className="!text-slate-500 dark:!text-slate-400 !text-xs !mt-2">{t('resetNewPasswordSubtitle')}</p>
            </div>

            {errorMsg && (
              <div className="!mb-5 !p-3 !bg-red-50 dark:!bg-red-500/10 !border-l-4 !border-red-500 !text-red-600 dark:!text-red-400 !text-xs !font-bold !rounded-r-md">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="!flex !flex-col !gap-4">
              <div>
                <label className="!block !text-[10px] !font-bold !text-slate-500 !uppercase !tracking-widest !mb-1.5">{t('resetNewPasswordPlaceholder')}</label>
                <div className="!relative">
                  <input
                    type={showPassword ? 'text' : 'password'} required minLength={6} value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-lg !pl-4 !pr-10 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="!absolute !right-3 !top-1/2 !-translate-y-1/2 !text-slate-400 hover:!text-slate-600 dark:hover:!text-white !transition-colors"
                  >
                    {showPassword ? <EyeOff className="!w-4 !h-4" /> : <Eye className="!w-4 !h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="!block !text-[10px] !font-bold !text-slate-500 !uppercase !tracking-widest !mb-1.5">{t('resetConfirmPasswordPlaceholder')}</label>
                <input
                  type={showPassword ? 'text' : 'password'} required minLength={6} value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-lg !px-4 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !transition-all"
                />
              </div>

              <button
                type="submit" disabled={loading || sessionReady === null}
                className="!w-full !mt-2 !py-3 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-lg !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg disabled:!opacity-50 !flex !items-center !justify-center"
              >
                {loading ? '...' : sessionReady === null ? '...' : t('resetSaveBtn')}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
