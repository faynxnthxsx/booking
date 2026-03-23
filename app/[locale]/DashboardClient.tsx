// app/[locale]/DashboardClient.tsx
'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function DashboardClient({ stats }: { stats: any }) {
  const requestData = [
    { name: 'Pending', value: stats.pending, fill: '#ffb84d' },
    { name: 'Approved', value: stats.approved, fill: '#00ff88' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Most Borrowed Chart */}
      <div className="bg-[#1a1f2e] border border-white/5 rounded-xl p-6 shadow-xl">
        <h2 className="text-xl font-bold mb-6">Most Borrowed Equipment</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={stats.topEquipment}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2e3847" vertical={false} />
            <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
            <YAxis stroke="#9ca3af" fontSize={12} />
            <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px' }} />
            <Bar dataKey="count" fill="#00d9ff" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Request Status Pie */}
      <div className="bg-[#1a1f2e] border border-white/5 rounded-xl p-6 shadow-xl">
        <h2 className="text-xl font-bold mb-6">Request Status</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={requestData}
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {requestData.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}