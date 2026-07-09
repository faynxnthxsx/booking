'use client';

import { useState, useRef, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { ChevronDown } from 'lucide-react';

export default function ProfilePage() {
  const t = useTranslations('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // 🟢 เอาไว้หมุนสปินเนอร์ตอนรออัปโหลดรูป

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [user, setUser] = useState({
    name: '',
    email: '',
    department: 'IT Infrastructure',
    lateReturns: 0,
    pendingRequests: 0,
    avatar: '', 
    isGoogleLinked: false, 
  });

  const [prefs, setPreferences] = useState({
    notifyEmail: true,
    notifyLine: false,
  });

  const [editForm, setEditForm] = useState({ ...user });
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 🟢 State สำหรับเก็บไฟล์ที่ผู้ใช้เลือก เพื่อรอส่งขึ้น Storage ตอนกด Save
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    setMounted(true);
    
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        
        const { count: pendingCount } = await supabase
          .from('requests')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', session.user.id)
          .eq('status', 'PENDING');

        const fallbackName = session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User';
        const googleImage = session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture;
        const safeAvatar = googleImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=0D8ABC&color=fff&size=256&bold=true`;

        const userData = {
          name: fallbackName,
          email: session.user.email || '',
          department: session.user.user_metadata?.department || 'IT Infrastructure', 
          lateReturns: 0, 
          pendingRequests: pendingCount || 0,
          avatar: safeAvatar, 
          isGoogleLinked: session.user.app_metadata?.providers?.includes('google') || false,
        };
        
        setUser(userData);
        setEditForm(userData);
      }
    };

    fetchData();
  }, []);

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/${locale}/check-role` },
    });
    if (error) console.error('Login Error:', error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
    router.push(`/${locale}/login`); 
  };

  // 🟢 1. โชว์แค่รูปพรีวิว (URL ปลอม) ยังไม่อัปโหลดจริง
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file); // เซฟไฟล์ตัวจริงรอไว้
      const previewUrl = URL.createObjectURL(file); // สร้างลิงก์โชว์ชั่วคราว
      setEditForm({ ...editForm, avatar: previewUrl });
    }
  };

  // 🟢 2. กดเซฟ -> อัปโหลดขึ้น Storage -> เอา URL สั้นไปเก็บใน Metadata
  const handleSave = async () => {
    setIsSaving(true);
    let finalAvatarUrl = user.avatar; // ตั้งค่าเริ่มต้นเป็นรูปเดิมก่อน

    const { data: { user: currentUser } } = await supabase.auth.getUser();

    // ถ้ามีการกดเลือกไฟล์รูปใหม่
    if (selectedFile && currentUser) {
      // ตั้งชื่อไฟล์ไม่ให้ซ้ำ (User ID + ตัวเลขสุ่ม + นามสกุลไฟล์)
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${currentUser.id}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      
      // 🚀 อัปโหลดขึ้น Storage ถังชื่อ 'avatars'
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, selectedFile, { upsert: true });

      if (!uploadError) {
        // ขอ URL แบบ Public มาใช้
        const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
        finalAvatarUrl = data.publicUrl;
      } else {
        console.error("Upload Error:", uploadError.message);
        // ถ้าอัปโหลดพัง ก็ยอมให้ใช้รูปเดิมต่อไป
      }
    }

    // เซฟ Metadata (URL รูปสั้นๆ ไม่ระเบิด Cookie)
    await supabase.auth.updateUser({
      data: {
        full_name: editForm.name,
        department: editForm.department,
        avatar_url: finalAvatarUrl
      }
    });

    setUser({ ...editForm, avatar: finalAvatarUrl });
    setSelectedFile(null); // ล้างไฟล์ที่ค้างไว้
    setIsEditing(false);
    setIsSaving(false);
    router.refresh();
  };

  const handleCancel = () => {
    setEditForm({ ...user });
    setSelectedFile(null); // เคลียร์ไฟล์เผื่อคนกดเลือกแล้วเปลี่ยนใจ
    setIsEditing(false);
  };

  const updatePreference = (key: string, value: any) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  const changeLanguage = (newLocale: string) => {
    if (newLocale === locale) return;
    const newPath = pathname.replace(`/${locale}`, `/${newLocale}`);
    router.replace(newPath);
  };

  const departments = ['IT Infrastructure', 'Software Development', 'Marketing', 'Human Resources', 'Accounting'];

  if (!mounted) return null;

  return (
    <div className="!w-full !bg-slate-50 dark:!bg-[#060913] !flex !justify-center !pb-32 !font-sans !transition-colors !duration-300 text-slate-900 dark:text-white" style={{ minHeight: 'calc(100vh - 80px)' }}>
      <div className="!w-full !max-w-[1024px] !px-4 md:!px-8 !flex !flex-col !gap-8 !relative !z-10" style={{ paddingTop: '4rem' }}>
        
        {/* Header */}
        <div className="!flex !flex-col sm:!flex-row !justify-between !items-start sm:!items-end !mb-2 !gap-4">
          <div className="!flex !flex-col !text-left">
            <h1 className="!text-3xl md:!text-4xl !font-extrabold !text-slate-900 dark:!text-white !tracking-tight !mb-1">
              {t('title')}
            </h1>
            <p className="!text-slate-500 dark:!text-slate-400 !text-sm md:!text-base !uppercase !tracking-widest !font-bold">
              {t('subtitle')}
            </p>
          </div>
          
          {!isEditing ? (
            <button 
              onClick={() => setIsEditing(true)}
              className="!px-6 !py-3 !bg-slate-900 dark:!bg-[#15192b] !border !border-slate-800 dark:!border-slate-700 !text-white !rounded-xl !font-bold hover:!bg-slate-800 hover:!shadow-lg !transition-all !flex !items-center !gap-2 !text-sm !uppercase !tracking-widest"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              {t('editBtn')}
            </button>
          ) : (
            <div className="!flex !gap-3">
              <button onClick={handleCancel} disabled={isSaving} className="!px-6 !py-3 !bg-slate-200 dark:!bg-[#15192b] !text-slate-600 dark:!text-slate-300 !rounded-xl !font-bold hover:!bg-slate-300 dark:hover:!bg-slate-800 !transition-all !text-sm !uppercase !tracking-widest disabled:!opacity-50">
                {t('cancelBtn')}
              </button>
              <button onClick={handleSave} disabled={isSaving} className="!px-6 !py-3 !bg-blue-600 !text-white !rounded-xl !font-bold hover:!bg-blue-700 !shadow-lg hover:!-translate-y-0.5 !transition-all !flex !items-center !gap-2 !text-sm !uppercase !tracking-widest disabled:!opacity-50">
                {/* 🟢 อัปเกรดปุ่มเซฟให้หมุนติ้วๆ ตอนอัปโหลดรูป */}
                {isSaving ? (
                  <svg className="!animate-spin !h-4 !w-4 !text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="!opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="!opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                )}
                {isSaving ? 'กำลังบันทึก...' : t('saveBtn')}
              </button>
            </div>
          )}
        </div>

        {/* Layout Grid */}
        <div className="!grid !grid-cols-1 lg:!grid-cols-12 !gap-8">
          
          <div className="lg:!col-span-4 !flex !flex-col !gap-6">
            <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-3xl !p-8 !shadow-sm !flex !flex-col !items-center !text-center !transition-colors !duration-300">
              
              <div 
                className={`!relative !mb-6 !inline-block ${isEditing ? '!cursor-pointer group' : ''}`}
                onClick={() => isEditing && fileInputRef.current?.click()}
                title={isEditing ? "คลิกเพื่อเปลี่ยนรูปโปรไฟล์" : ""}
              >
                <div className={`!w-40 !h-40 !rounded-full !border-4 !border-slate-50 dark:!border-[#0b101e] !shadow-lg !overflow-hidden !bg-slate-100 dark:!bg-slate-800 !relative !z-10 !transition-transform ${isEditing ? 'group-hover:!scale-[1.02]' : ''}`}>
                  {user.avatar ? (
                    <img 
                      src={isEditing ? editForm.avatar : user.avatar} 
                      alt="Avatar" 
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null; 
                        target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D8ABC&color=fff&size=256&bold=true`;
                      }}
                      className={`!w-full !h-full !object-cover !transition-all !duration-300 ${isEditing ? 'group-hover:!opacity-40' : ''}`} 
                    />
                  ) : (
                    <div className="!w-full !h-full !bg-slate-200 dark:!bg-slate-700 !animate-pulse"></div>
                  )}
                  
                  {isEditing && (
                    <div className="!absolute !inset-0 !flex !flex-col !items-center !justify-center !opacity-0 group-hover:!opacity-100 !transition-opacity !bg-black/50 !text-white">
                      <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="!mb-1"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                      <span className="!text-xs !font-bold !uppercase !tracking-widest">อัปโหลดรูป</span>
                    </div>
                  )}
                </div>

                {isEditing && (
                  <div className="!absolute !bottom-2 !right-2 !bg-blue-600 !p-2.5 !rounded-full !border-[3px] !border-white dark:!border-[#15192b] !text-white !z-20 !shadow-md group-hover:!scale-110 !transition-transform">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                  </div>
                )}

                <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="!hidden" />
              </div>

              {isEditing ? (
                <input 
                  type="text" 
                  value={editForm.name} 
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  className="!w-full !text-center !text-xl !font-black !bg-slate-50 dark:!bg-[#0b101e] !border !border-blue-500 !rounded-lg !py-2 !px-4 !outline-none !text-slate-900 dark:!text-white !mb-3 !transition-colors"
                />
              ) : (
                <h2 className="!text-2xl !font-black !text-slate-900 dark:!text-white !mb-3">{user.name}</h2>
              )}

              <span className="!px-4 !py-1.5 !bg-slate-100 dark:!bg-[#0b101e] !text-slate-600 dark:!text-slate-400 !text-xs !font-bold !rounded-lg !uppercase !tracking-widest !border !border-slate-200 dark:!border-slate-800 !mb-8 !w-full !truncate">
                {user.department}
              </span>

              <div className="!mt-auto !w-full !pt-6 !border-t !border-slate-100 dark:!border-slate-800">
                <button onClick={handleLogout} className="!w-full !py-3.5 !bg-red-50 dark:!bg-red-500/10 !text-red-600 dark:!text-red-400 !border !border-red-200 dark:!border-red-500/20 !rounded-xl !font-bold !text-sm !uppercase !tracking-widest hover:!bg-red-600 hover:!text-white hover:dark:!bg-red-500 hover:dark:!text-white !transition-all !duration-300">
                  {t('logout')}
                </button>
              </div>
            </div>
            
            <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-3xl !p-6 !shadow-sm !transition-colors !duration-300">
              <h3 className="!text-sm !font-bold !text-slate-500 dark:!text-slate-400 !uppercase !tracking-widest !mb-4">{t('statsTitle')}</h3>
              
              <div className="!flex !justify-between !items-center !p-4 !bg-slate-50 dark:!bg-[#0b101e] !rounded-xl !border !border-slate-100 dark:!border-slate-800/80 !mb-3">
                <span className="!text-sm !font-bold !text-slate-700 dark:!text-slate-300">{t('statPending')}</span>
                <span className="!text-2xl !font-black !text-amber-500">{user.pendingRequests}</span>
              </div>
              
              <div className="!flex !justify-between !items-center !p-4 !bg-slate-50 dark:!bg-[#0b101e] !rounded-xl !border !border-slate-100 dark:!border-slate-800/80">
                <span className="!text-sm !font-bold !text-slate-700 dark:!text-slate-300">{t('statLate')}</span>
                <div className="!flex !items-baseline !gap-1">
                  <span className={`!text-2xl !font-black ${user.lateReturns > 0 ? '!text-red-500' : '!text-cyan-500'}`}>{user.lateReturns}</span>
                  <span className="!text-xs !font-bold !text-slate-400">{t('statTimes')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:!col-span-8 !flex !flex-col !gap-6">
            <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-3xl !p-6 md:!p-8 !shadow-sm !transition-colors !duration-300">
              <h3 className="!text-lg !font-bold !text-slate-800 dark:!text-white !mb-6 !flex !items-center !gap-2 !border-b !border-slate-100 dark:!border-slate-800 !pb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="!text-blue-500"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                {t('personalInfo')}
              </h3>
              <div className="!grid !grid-cols-1 md:!grid-cols-2 !gap-6">
                <div className="!flex !flex-col !gap-2">
                  <label className="!text-xs !font-bold !text-slate-500 dark:!text-slate-400 !uppercase !tracking-widest">{t('email')}</label>
                  <div className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-800 !rounded-xl !px-4 !py-3 !font-medium !text-slate-700 dark:!text-slate-300 !truncate">{user.email || 'Not connected'}</div>
                </div>
                <div className="!flex !flex-col !gap-2">
                  <label className="!text-xs !font-bold !text-slate-500 dark:!text-slate-400 !uppercase !tracking-widest">{t('department')}</label>
                  {isEditing ? (
                    <div className="!relative">
                      <select value={editForm.department} onChange={(e) => setEditForm({...editForm, department: e.target.value})} className="!w-full !appearance-none !bg-slate-50 dark:!bg-[#0b101e] !border !border-blue-500 !rounded-xl !pl-4 !pr-10 !py-3 !font-medium !text-slate-900 dark:!text-white !outline-none focus:!ring-2 focus:!ring-blue-500/20 !transition-all !cursor-pointer">
                        {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                      </select>
                      <ChevronDown size={16} className="!pointer-events-none !absolute !right-3 !top-1/2 !-translate-y-1/2 !text-slate-400" />
                    </div>
                  ) : (
                    <div className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-800 !rounded-xl !px-4 !py-3 !font-medium !text-slate-700 dark:!text-slate-300 !truncate">{user.department}</div>
                  )}
                </div>
              </div>
            </div>

            <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-3xl !p-6 md:!p-8 !shadow-sm !transition-colors !duration-300">
              <h3 className="!text-lg !font-bold !text-slate-800 dark:!text-white !mb-6 !flex !items-center !gap-2 !border-b !border-slate-100 dark:!border-slate-800 !pb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="!text-cyan-500"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                {t('connectTitle')}
              </h3>
              <div className="!flex !flex-col sm:!flex-row !justify-between !items-center !p-5 !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !bg-slate-50 dark:!bg-[#0b101e] !gap-4">
                <div className="!flex !items-center !gap-4">
                  <div className="!w-12 !h-12 !bg-white !rounded-full !flex !items-center !justify-center !shadow-sm !border !border-slate-100 dark:!border-slate-700">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="24px" height="24px">
                      <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
                      <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
                      <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
                      <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
                    </svg>
                  </div>
                  <div className="!flex !flex-col">
                    <span className="!font-bold !text-slate-800 dark:!text-white">{t('googleAccount')}</span>
                    <span className="!text-xs !text-slate-500 dark:!text-slate-400">{user.isGoogleLinked ? t('googleConnected') : t('googleDisconnected')}</span>
                  </div>
                </div>
                {!user.isGoogleLinked ? (
                  <button onClick={handleGoogleLogin} className="!px-5 !py-2.5 !bg-blue-600 !text-white !rounded-lg !font-bold !text-xs !uppercase !tracking-widest hover:!bg-blue-700 !shadow-md !transition-all">
                    {t('btnConnect')}
                  </button>
                ) : (
                  <span className="!text-cyan-500 !font-bold !text-xs">CONNECTED</span>
                )}
              </div>
            </div>

            <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-3xl !p-6 md:!p-8 !shadow-sm !transition-colors !duration-300">
              <h3 className="!text-lg !font-bold !text-slate-800 dark:!text-white !mb-6 !flex !items-center !gap-2 !border-b !border-slate-100 dark:!border-slate-800 !pb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="!text-purple-500"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                {t('prefTitle')}
              </h3>
              
              <div className="!flex !flex-col !gap-6">
                <div className="!flex !flex-col md:!flex-row !justify-between md:!items-center !gap-4 !pb-6 !border-b !border-slate-100 dark:!border-slate-800/80">
                  <div className="!flex !flex-col">
                    <span className="!font-bold !text-slate-800 dark:!text-white !text-sm">{t('themeLabel')}</span>
                    <span className="!text-xs !text-slate-500 dark:!text-slate-400">{t('themeDesc')}</span>
                  </div>
                  <div className="!inline-flex !bg-slate-100 dark:!bg-[#0b101e] !p-1 !rounded-xl !border !border-slate-200 dark:!border-slate-800">
                    <button onClick={() => setTheme('light')} className={`!flex !items-center !gap-2 !px-4 !py-2 !rounded-lg !text-xs !font-bold !transition-all ${theme === 'light' ? '!bg-white dark:!bg-slate-800 !text-blue-600 dark:!text-blue-400 !shadow-sm' : '!text-slate-500 dark:!text-slate-400 hover:!text-slate-700 dark:hover:!text-slate-200'}`}>Light</button>
                    <button onClick={() => setTheme('dark')} className={`!flex !items-center !gap-2 !px-4 !py-2 !rounded-lg !text-xs !font-bold !transition-all ${theme === 'dark' ? '!bg-white dark:!bg-slate-800 !text-blue-600 dark:!text-blue-400 !shadow-sm' : '!text-slate-500 dark:!text-slate-400 hover:!text-slate-700 dark:hover:!text-slate-200'}`}>Dark</button>
                  </div>
                </div>

                <div className="!flex !flex-col md:!flex-row !justify-between md:!items-center !gap-4 !pb-6 !border-b !border-slate-100 dark:!border-slate-800/80">
                  <div className="!flex !flex-col">
                    <span className="!font-bold !text-slate-800 dark:!text-white !text-sm">{t('langLabel')}</span>
                    <span className="!text-xs !text-slate-500 dark:!text-slate-400">{t('langDesc')}</span>
                  </div>
                  <div className="!inline-flex !bg-slate-100 dark:!bg-[#0b101e] !p-1 !rounded-xl !border !border-slate-200 dark:!border-slate-800">
                    <button onClick={() => changeLanguage('th')} className={`!px-5 !py-2 !rounded-lg !text-xs !font-bold !transition-all ${locale === 'th' ? '!bg-white dark:!bg-slate-800 !text-blue-600 dark:!text-blue-400' : '!text-slate-500'}`}>ไทย</button>
                    <button onClick={() => changeLanguage('en')} className={`!px-5 !py-2 !rounded-lg !text-xs !font-bold !transition-all ${locale === 'en' ? '!bg-white dark:!bg-slate-800 !text-blue-600 dark:!text-blue-400' : '!text-slate-500'}`}>EN</button>
                  </div>
                </div>

                <div className="!flex !flex-col !gap-4">
                  <div className="!flex !flex-col">
                    <span className="!font-bold !text-slate-800 dark:!text-white !text-sm">{t('notiLabel')}</span>
                    <span className="!text-xs !text-slate-500 dark:!text-slate-400">{t('notiDesc')}</span>
                  </div>
                  <div className="!flex !flex-col !gap-3 !bg-slate-50 dark:!bg-[#0b101e] !p-4 !rounded-xl !border !border-slate-100 dark:!border-slate-800/80">
                    <div className="!flex !justify-between !items-center">
                      <span className="!text-sm !font-semibold !text-slate-700 dark:!text-slate-300 !flex !items-center !gap-2"><span className="!text-lg">📧</span> {t('notiEmail')}</span>
                      <button onClick={() => updatePreference('notifyEmail', !prefs.notifyEmail)} className={`!w-11 !h-6 !rounded-full !transition-colors !relative ${prefs.notifyEmail ? '!bg-cyan-500' : '!bg-slate-300 dark:!bg-slate-600'}`}>
                        <div className={`!w-4 !h-4 !bg-white !rounded-full !absolute !top-1 !transition-transform ${prefs.notifyEmail ? '!translate-x-6' : '!translate-x-1'}`}></div>
                      </button>
                    </div>
                    <div className="!flex !justify-between !items-center">
                      <span className="!text-sm !font-semibold !text-slate-700 dark:!text-slate-300 !flex !items-center !gap-2"><span className="!text-lg">💬</span> {t('notiLine')}</span>
                      <button onClick={() => updatePreference('notifyLine', !prefs.notifyLine)} className={`!w-11 !h-6 !rounded-full !transition-colors !relative ${prefs.notifyLine ? '!bg-cyan-500' : '!bg-slate-300 dark:!bg-slate-600'}`}>
                        <div className={`!w-4 !h-4 !bg-white !rounded-full !absolute !top-1 !transition-transform ${prefs.notifyLine ? '!translate-x-6' : '!translate-x-1'}`}></div>
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}