import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // 🟢 อ่าน locale จาก cookie ที่ next-intl เก็บไว้ (NEXT_LOCALE) แทนที่จะ
  // hardcode เป็น /th เสมอ — ผู้ใช้ที่เลือกภาษาอังกฤษไว้จะได้ไม่หลุดกลับไทย
  const cookieStore = await cookies()
  const locale = cookieStore.get('NEXT_LOCALE')?.value === 'en' ? 'en' : 'th'

  if (code) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.set({ name, value: '', ...options })
          },
        },
      }
    )
    
    // แลก Code เป็น Session
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (error) {
      console.error('Auth error:', error.message)
      return NextResponse.redirect(`${origin}/auth/auth-error`)
    }
  }

  // ล็อคอินเสร็จให้เด้งกลับหน้า Profile ตาม locale ที่ผู้ใช้ตั้งไว้
  return NextResponse.redirect(`${origin}/${locale}/profile`)
}