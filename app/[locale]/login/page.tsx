'use client';

import { useState, Suspense } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Eye, EyeOff, Mail } from 'lucide-react';

function AuthPageContent() {
  const locale = useLocale();
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  // 🟢 ปลายทางเดิมก่อนโดนเตะมา login (เช่น สแกน QR ตั๋วคืน/ยืมตอนยังไม่ login)
  // เช็คว่าเป็น path ภายในเท่านั้น กัน open-redirect ไปโดเมนอื่น
  const rawNext = searchParams.get('next');
  const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const isLoginMode = mode === 'login';

  const switchMode = (next: 'login' | 'signup' | 'forgot') => {
    setMode(next);
    setErrorMsg('');
    setResetSent(false);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        // 🔴 เปลี่ยนให้เด้งไปหน้าตรวจบัตร (check-role) แทนการไปหน้า admin ตรงๆ
        // 🟢 ถ้ามี next ให้กลับไปที่นั่นตรงๆ เลย ข้าม role-routing ของ check-role
        router.push(next || `/${locale}/check-role`);
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert(locale === 'en' ? 'Registration successful!' : 'สมัครสมาชิกสำเร็จ! คุณสามารถเข้าสู่ระบบได้เลย');
        switchMode('login');
      }
    } catch (error: any) {
      console.error("Supabase Error:", error);
      setErrorMsg(error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setLoading(false);
    }
  };

  // 🟢 ส่งลิงก์รีเซ็ตรหัสผ่านไปทางอีเมล ผ่าน Supabase (ของจริง ไม่ใช่ปุ่มหลอก)
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/${locale}/reset-password`,
      });
      if (error) throw error;
      setResetSent(true);
    } catch (error: any) {
      console.error("Supabase Error:", error);
      setErrorMsg(error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      // 🟢 ส่ง next ผ่าน check-role ไปด้วย (ต้องเป็น query param เพราะ Google
      // OAuth เป็น full-page navigation คนละรอบ state ในเครื่องหายหมด)
      const checkRoleUrl = `${window.location.origin}/${locale}/check-role${next ? `?next=${encodeURIComponent(next)}` : ''}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        // 🔴 เปลี่ยน URL ขากลับ ให้เด้งมาที่หน้าตรวจบัตร (check-role)
        options: { redirectTo: checkRoleUrl },
      });
      if (error) throw error;
    } catch (error) {
      console.error(error);
      alert('Error connecting to Google');
    }
  };

  return (
    <div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913] !flex !items-center !justify-center !px-4 !font-sans">
      <div className="!w-full !max-w-[400px] !bg-white dark:!bg-[#15192b] !rounded-[1.5rem] !shadow-2xl !p-8 !border !border-slate-200 dark:!border-slate-800">

        {mode === 'forgot' ? (
          <>
            {/* Header */}
            <div className="!text-center !mb-8">
              <h1 className="!text-2xl !font-black !text-slate-900 dark:!text-white !tracking-tight">
                {resetSent ? t('resetSentTitle') : t('resetTitle')}
              </h1>
              <p className="!text-slate-500 dark:!text-slate-400 !text-xs !mt-2">
                {resetSent
                  ? t('resetSentDesc', { email })
                  : t('resetSubtitle')}
              </p>
            </div>

            {errorMsg && (
              <div className="!mb-5 !p-3 !bg-red-50 dark:!bg-red-500/10 !border-l-4 !border-red-500 !text-red-600 dark:!text-red-400 !text-xs !font-bold !rounded-r-md">
                {errorMsg}
              </div>
            )}

            {resetSent ? (
              <div className="!flex !flex-col !items-center !gap-6 !py-4">
                <div className="!w-16 !h-16 !rounded-full !bg-blue-50 dark:!bg-blue-500/10 !flex !items-center !justify-center">
                  <Mail className="!w-7 !h-7 !text-blue-600 dark:!text-[#00d9ff]" />
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="!w-full !py-3 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-lg !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg"
                >
                  {t('resetBackToLogin')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="!flex !flex-col !gap-4">
                <div>
                  <label className="!block !text-[10px] !font-bold !text-slate-500 !uppercase !tracking-widest !mb-1.5">Email</label>
                  <input
                    type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-lg !px-4 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !transition-all"
                  />
                </div>

                <button
                  type="submit" disabled={loading}
                  className="!w-full !mt-2 !py-3 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-lg !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg disabled:!opacity-50 !flex !items-center !justify-center"
                >
                  {loading ? '...' : t('resetSendBtn')}
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="!text-center !text-xs !font-bold !text-blue-600 dark:!text-[#00d9ff] hover:!underline !mt-2"
                >
                  {t('resetBackToLogin')}
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            {/* Header */}
            <div className="!text-center !mb-8">
              <h1 className="!text-2xl !font-black !text-slate-900 dark:!text-white !tracking-tight">
                {isLoginMode ? t('welcomeMessage') : (locale === 'en' ? 'Create an Account' : 'สมัครสมาชิกใหม่')}
              </h1>
              <p className="!text-slate-500 dark:!text-slate-400 !text-xs !mt-2">
                {isLoginMode ? t('subtitle') : (locale === 'en' ? 'Sign up to manage equipment' : 'สมัครสมาชิกเพื่อเริ่มใช้งานระบบ Asset Terminal')}
              </p>
            </div>

            {errorMsg && (
              <div className="!mb-5 !p-3 !bg-red-50 dark:!bg-red-500/10 !border-l-4 !border-red-500 !text-red-600 dark:!text-red-400 !text-xs !font-bold !rounded-r-md">
                {errorMsg}
              </div>
            )}

            {/* Google Button */}
            <button
              onClick={signInWithGoogle}
              className="!w-full !mb-6 !py-2.5 !bg-white dark:!bg-[#0b101e] !text-slate-700 dark:!text-slate-300 !border !border-slate-200 dark:!border-slate-700 !rounded-lg !font-bold !text-sm !flex !items-center !justify-center !gap-3 hover:!bg-slate-50 dark:hover:!bg-[#0f172a] !transition-colors !shadow-sm"
            >
              <svg width="18" height="18" viewBox="0 0 20 20"><path d="M19.6 10.23c0-.82-.07-1.42-.22-2.05H10v3.86h5.5c-.15.96-.8 2.33-2.14 3.24l-.02.13 3.12 2.42.22.02c1.98-1.83 3.12-4.52 3.12-7.62z" fill="#4285F4"/><path d="M10 20c2.7 0 4.96-.89 6.62-2.42l-3.32-2.57c-.9.61-2.06 1.01-3.3 1.01-2.54 0-4.7-1.7-5.47-4.01l-.12.01-3.21 2.48-.04.12C3.19 17.61 6.38 20 10 20z" fill="#34A853"/><path d="M4.53 12.02c-.2-.61-.31-1.26-.31-1.92s.11-1.31.3-1.92l-.01-.15-3.21-2.48-.1.05C.42 7.15 0 8.53 0 10s.42 2.85 1.21 4.41l3.32-2.39z" fill="#FBBC05"/><path d="M10 3.86c1.88 0 3.15.81 3.88 1.49l2.87-2.8C15 1.01 12.7 0 10 0 6.38 0 3.19 2.39 1.21 5.59l3.31 2.56c.78-2.31 2.94-4.15 5.48-4.15z" fill="#EA4335"/></svg>
              {t('googleButton') || (locale === 'en' ? 'Continue with Google' : 'เข้าสู่ระบบด้วย Google')}
            </button>

            <div className="!relative !mb-6 !text-center">
              <div className="!absolute !inset-0 !flex !items-center"><div className="!w-full !border-t !border-slate-200 dark:!border-slate-800"></div></div>
              <span className="!relative !bg-white dark:!bg-[#15192b] !px-3 !text-[10px] !font-bold !text-slate-400 !uppercase !tracking-widest">or</span>
            </div>

            <form onSubmit={handleAuth} className="!flex !flex-col !gap-4">
              <div>
                <label className="!block !text-[10px] !font-bold !text-slate-500 !uppercase !tracking-widest !mb-1.5">Email</label>
                <input
                  type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-lg !px-4 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !transition-all"
                />
              </div>

              <div>
                <div className="!flex !justify-between !items-center !mb-1.5">
                  <label className="!text-[10px] !font-bold !text-slate-500 !uppercase !tracking-widest">Password</label>
                  {isLoginMode && (
                    <button type="button" onClick={() => switchMode('forgot')} className="!text-[10px] !font-bold !text-blue-600 dark:!text-blue-400 hover:!underline">
                      {t('forgotPassword') || 'Forgot Password?'}
                    </button>
                  )}
                </div>
                <div className="!relative">
                  <input
                    type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)}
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

              <button
                type="submit" disabled={loading}
                className="!w-full !mt-2 !py-3 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-lg !font-black !text-sm !tracking-widest !uppercase !transition-all !shadow-lg disabled:!opacity-50 !flex !items-center !justify-center"
              >
                {loading ? '...' : (isLoginMode ? t('signInButton') : (locale === 'en' ? 'SIGN UP' : 'ยืนยันการสมัคร'))}
              </button>
            </form>

            <div className="!mt-6 !text-center !text-xs !font-medium !text-slate-500 dark:!text-slate-400">
              {isLoginMode ? t('noAccountPrompt') : (locale === 'en' ? 'Already have an account?' : 'มีบัญชีอยู่แล้วใช่ไหม?')}
              {' '}
              <button type="button" onClick={() => switchMode(isLoginMode ? 'signup' : 'login')} className="!text-blue-600 dark:!text-[#00d9ff] !font-bold hover:!underline">
                {isLoginMode ? t('signUpLink') : t('signInButton')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913]" />}>
      <AuthPageContent />
    </Suspense>
  );
}
