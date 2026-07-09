'use client';

import { useState, useEffect, type ComponentType, type CSSProperties } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useTranslations } from 'next-intl';
import { Package, Clock, AlertTriangle, PackageCheck, ClipboardList } from 'lucide-react';

type TrendPoint = { month: string; borrowed: number; returned: number };
type IconComponent = ComponentType<{ size?: number; className?: string; style?: CSSProperties }>;

const StatCard = ({ label, value, icon: Icon, tone, accentClass }: { label: string; value: number; icon: IconComponent; tone: 'primary' | 'default'; accentClass?: string }) => {
  if (tone === 'primary') {
    return (
      <div className="!bg-blue-600 !p-6 !rounded-3xl !text-white !shadow-lg !shadow-blue-500/20 !flex !flex-col !justify-center !gap-1 !transition-all hover:!shadow-xl hover:!shadow-blue-500/30">
        <div className="!flex !items-center !justify-between">
          <span className="!text-[10px] !font-bold !uppercase !tracking-[0.2em] !opacity-80">{label}</span>
          <Icon size={16} className="!opacity-70" />
        </div>
        <span className="!text-5xl !font-black !tracking-tighter">{value}</span>
      </div>
    );
  }
  return (
    <div className="!bg-white dark:!bg-[#15192b] !p-6 !rounded-3xl !border !border-slate-100 dark:!border-white/5 !shadow-sm !flex !flex-col !justify-center !gap-1 !transition-all hover:!shadow-md">
      <div className="!flex !items-center !justify-between">
        <span className="!text-[10px] !font-bold !text-slate-500 !uppercase !tracking-[0.2em]">{label}</span>
        <Icon size={16} className={accentClass ?? '!text-slate-300 dark:!text-slate-600'} />
      </div>
      <span className={`!text-4xl !font-black !tracking-tighter ${accentClass ?? '!text-slate-800 dark:!text-white'}`}>{value}</span>
    </div>
  );
};

const CircularGauge = ({ percentage, color, label, icon: Icon }: { percentage: number, color: string, label: string, icon: any }) => {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  
  return (
    <div className="!flex !items-center !gap-5 !bg-slate-50 dark:!bg-[#0b101e] !p-5 !rounded-2xl !border !border-slate-200 dark:!border-white/5 !transition-all hover:!shadow-md">
      <div className="!relative !w-20 !h-20 !flex !items-center !justify-center">
        <svg className="!transform !-rotate-90 !w-full !h-full">
          <circle cx="40" cy="40" r={radius} stroke="currentColor" className="!text-slate-200 dark:!text-[#2a2d3d]" strokeWidth="6" fill="transparent" />
          <circle cx="40" cy="40" r={radius} stroke={color} strokeWidth="6" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className="!transition-all !duration-1000 !ease-out" />
        </svg>
        <div className="!absolute !flex !flex-col !items-center !justify-center">
          <span className="!text-lg !font-black !text-slate-900 dark:!text-white">{percentage || 0}%</span>
        </div>
      </div>
      <div className="!flex !flex-col !gap-0.5">
        <div className="!flex !items-center !gap-2">
          <Icon size={14} style={{ color }} />
          <span className="!text-[10px] !font-bold !text-slate-500 dark:!text-slate-400 !uppercase !tracking-widest">{label}</span>
        </div>
        <span className="!text-xl !font-black !text-slate-800 dark:!text-white">Active Status</span>
      </div>
    </div>
  );
};

export default function DashboardPage() {
  const tDash = useTranslations('Dashboard');
  const [stats, setStats] = useState({ total: 0, available: 0, inUse: 0, maintenance: 0, returned: 0, pending: 0 });
  const [trend, setTrend] = useState<TrendPoint[]>([]);

  // 🟢 เพิ่ม State สำหรับดักการ Render ของ Client ฝั่ง Browser ป้องกันกราฟพัง
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // บอกระบบว่าโหลด UI ฝั่ง Client เสร็จแล้ว โชว์กราฟได้
    setIsMounted(true);

    const fetchStats = async () => {
      const res = await fetch('/api/stats');
      if (!res.ok) return;
      const data = await res.json();
      setStats({
        total: data.totalEquipment ?? 0,
        available: data.available ?? 0,
        inUse: data.inUse ?? 0,
        maintenance: data.maintenance ?? 0,
        returned: data.returned ?? 0,
        pending: data.pending ?? 0,
      });
      setTrend(data.trend ?? []);
    };
    fetchStats();
  }, []);

  const hasTrendActivity = trend.some((point) => point.borrowed > 0 || point.returned > 0);

  return (
    <div className="!w-full !min-h-[calc(100vh-80px)] !bg-white dark:!bg-[#060913] !p-4 md:!p-8 !font-sans">
      <div className="!max-w-[1400px] !mx-auto !space-y-6">
        
        {/* --- Top Stats Summary --- */}
        <div className="!grid !grid-cols-1 md:!grid-cols-4 !gap-4">
          <StatCard label={tDash('totalInventory')} value={stats.total} icon={Package} tone="primary" />
          <StatCard label={tDash('inUse')} value={stats.inUse} icon={Clock} tone="default" accentClass="!text-red-500" />
          <StatCard label={tDash('returnedTotal')} value={stats.returned} icon={PackageCheck} tone="default" accentClass="!text-cyan-500" />
          <StatCard label={tDash('pendingRequests')} value={stats.pending} icon={ClipboardList} tone="default" accentClass="!text-amber-500" />
        </div>

        {/* --- Main Dashboard Content --- */}
        <div className="!grid !grid-cols-1 lg:!grid-cols-3 !gap-6">
          
          {/* Graph Section */}
          <div className="lg:!col-span-2 !bg-white dark:!bg-[#15192b] !p-6 !rounded-[2.5rem] !border !border-slate-100 dark:!border-white/5 !shadow-xl">
            <div className="!flex !justify-between !items-center !mb-6 !px-2">
              <div>
                <h2 className="!text-lg !font-black !text-slate-900 dark:!text-white !tracking-tight">{tDash('trendsTitle')}</h2>
                <p className="!text-xs !text-slate-400">{tDash('trendsSubtitle')}</p>
              </div>
              <div className="!flex !gap-4">
                <div className="!flex !items-center !gap-1.5"><div className="!w-2 !h-2 !rounded-full !bg-red-500"></div><span className="!text-[10px] !font-bold !text-slate-400 !uppercase">{tDash('borrowed')}</span></div>
                <div className="!flex !items-center !gap-1.5"><div className="!w-2 !h-2 !rounded-full !bg-blue-500"></div><span className="!text-[10px] !font-bold !text-slate-400 !uppercase">{tDash('returned')}</span></div>
              </div>
            </div>
            
            <div className="!w-full !h-[300px] !relative">
              {/* 🟢 เช็ค isMounted ถ้ายังไม่โหลด ให้โชว์กล่องเปล่าๆ รอไปก่อน / ถ้าโหลดเสร็จค่อยโชว์กราฟพร้อมใส่ minWidth */}
              {!isMounted ? (
                <div className="!w-full !h-full !animate-pulse !bg-slate-50 dark:!bg-white/5 !rounded-2xl"></div>
              ) : (
                <>
                  <ResponsiveContainer width="99%" height="100%" minWidth={1} minHeight={1}>
                    <AreaChart data={trend} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorB" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient>
                        <linearGradient id="colorR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#64748b' }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={28} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#64748b' }} />
                      <Tooltip
                        cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '4 4' }}
                        contentStyle={{ borderRadius: '16px', border: '1px solid rgba(148,163,184,0.2)', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '12px' }}
                        labelStyle={{ fontWeight: 700, marginBottom: 4 }}
                        formatter={(value, name) => [value, name === 'borrowed' ? tDash('borrowed') : tDash('returned')] as [number, string]}
                      />
                      <Area type="monotone" dataKey="borrowed" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" fill="url(#colorB)" activeDot={{ r: 4 }} />
                      <Area type="monotone" dataKey="returned" stroke="#3b82f6" strokeWidth={2} strokeLinecap="round" fill="url(#colorR)" activeDot={{ r: 4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                  {!hasTrendActivity && (
                    <div className="!absolute !inset-0 !flex !items-center !justify-center !pointer-events-none">
                      <p className="!text-xs !font-semibold !text-slate-400 !bg-white/80 dark:!bg-[#15192b]/80 !px-4 !py-2 !rounded-full">
                        {tDash('trendsEmpty')}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Gauges Section */}
          <div className="!flex !flex-col !gap-4">
            <CircularGauge
              percentage={stats.total > 0 ? Math.round((stats.available / stats.total) * 100) : 0}
              color="#00d9ff" label={tDash('available')} icon={Package}
            />
            <CircularGauge
              percentage={stats.total > 0 ? Math.round((stats.inUse / stats.total) * 100) : 0}
              color="#3b82f6" label={tDash('inUse')} icon={Clock}
            />
            <CircularGauge
              percentage={stats.total > 0 ? Math.round((stats.maintenance / stats.total) * 100) : 0}
              color="#f59e0b" label={tDash('maintenance')} icon={AlertTriangle}
            />
          </div>

        </div>
      </div>
    </div>
  );
}