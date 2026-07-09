'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { useLocale } from 'next-intl';

export default function AdminDepartmentManage() {
  const locale = useLocale();
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // 🟢 State ควบคุม Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deptName, setDeptName] = useState('');

  // 🟢 1. READ: ดึงข้อมูลแผนกทั้งหมด
  const fetchDepartments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .order('name', { ascending: true }); // เรียงตามตัวอักษร A-Z
    
    if (!error && data) {
      setDepartments(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleAddNew = () => {
    setIsEditing(false);
    setEditId(null);
    setDeptName('');
    setIsModalOpen(true);
  };

  const handleEdit = (item: any) => {
    setIsEditing(true);
    setEditId(item.id);
    setDeptName(item.name);
    setIsModalOpen(true);
  };

  // 🟢 2 & 3. CREATE & UPDATE
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return alert('กรุณากรอกชื่อแผนก');

    if (isEditing && editId) {
      // แก้ไข
      const { error } = await supabase.from('departments').update({ name: deptName }).eq('id', editId);
      if (error) alert('Error updating: ' + error.message);
    } else {
      // เพิ่มใหม่
      const { error } = await supabase.from('departments').insert([{ name: deptName }]);
      if (error) alert('Error creating: ' + error.message);
    }

    setIsModalOpen(false);
    fetchDepartments(); 
  };

  // 🟢 4. DELETE
  const handleDelete = async (id: string) => {
    if (!window.confirm('คุณแน่ใจหรือไม่ที่จะลบแผนกนี้?')) return;
    
    const { error } = await supabase.from('departments').delete().eq('id', id);
    if (error) alert('Error deleting: ' + error.message);
    else fetchDepartments();
  };

  return (
    <div className="!p-8 !w-full !max-w-4xl !mx-auto !font-sans text-slate-800 dark:text-white" style={{ paddingTop: '4rem' }}>
      <div className="!flex !justify-between !items-center !mb-8">
        <div>
          <h1 className="!text-3xl !font-black">จัดการแผนก (Departments)</h1>
          <p className="!text-slate-500 !mt-1">เพิ่มหรือลบสาขา/แผนก เพื่อให้ผู้ใช้เลือกในหน้า Profile</p>
        </div>
        <button 
          onClick={handleAddNew}
          className="!bg-blue-600 hover:!bg-blue-700 !text-white !px-6 !py-3 !rounded-xl !font-bold !shadow-lg !transition-all"
        >
          + เพิ่มแผนกใหม่
        </button>
      </div>

      <div className="!bg-white dark:!bg-[#15192b] !rounded-2xl !shadow-sm !border !border-slate-200 dark:!border-slate-800 !overflow-hidden">
        {loading ? (
          <div className="!p-10 !text-center !text-slate-500">กำลังโหลดข้อมูล...</div>
        ) : (
          <table className="!w-full !text-left !border-collapse">
            <thead>
              <tr className="!bg-slate-50 dark:!bg-[#0b101e] !border-b !border-slate-200 dark:!border-slate-800">
                <th className="!p-4 !font-bold !text-sm">ชื่อแผนก / สาขา</th>
                <th className="!p-4 !font-bold !text-sm !text-right w-48">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {departments.length === 0 ? (
                <tr><td colSpan={2} className="!p-8 !text-center !text-slate-500">ยังไม่มีข้อมูลแผนก</td></tr>
              ) : (
                departments.map(item => (
                  <tr key={item.id} className="!border-b !border-slate-100 dark:!border-slate-800/50 hover:!bg-slate-50 dark:hover:!bg-slate-800/20">
                    <td className="!p-4 !font-bold !text-lg text-blue-600 dark:text-blue-400">{item.name}</td>
                    <td className="!p-4 !text-right !space-x-2">
                      <button onClick={() => handleEdit(item)} className="!px-3 !py-1.5 !bg-amber-100 !text-amber-700 hover:!bg-amber-200 !rounded-md !text-xs !font-bold">แก้ไข</button>
                      <button onClick={() => handleDelete(item.id)} className="!px-3 !py-1.5 !bg-red-100 !text-red-700 hover:!bg-red-200 !rounded-md !text-xs !font-bold">ลบ</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* 🟢 Modal Add/Edit */}
      {isModalOpen && (
        <div className="!fixed !inset-0 !z-50 !bg-black/50 !backdrop-blur-sm !flex !items-center !justify-center !p-4">
          <div className="!bg-white dark:!bg-[#15192b] !w-full !max-w-md !rounded-2xl !shadow-2xl !overflow-hidden">
            <div className="!p-6 !border-b !border-slate-200 dark:!border-slate-800 !flex !justify-between !items-center">
              <h2 className="!text-xl !font-black">{isEditing ? 'แก้ไขชื่อแผนก' : 'เพิ่มแผนกใหม่'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="!text-slate-400 hover:!text-red-500 !font-bold">X</button>
            </div>
            
            <form onSubmit={handleSave} className="!p-6 !flex !flex-col !gap-4">
              <div>
                <label className="!block !text-sm !font-bold !mb-2 text-slate-700 dark:text-slate-300">ระบุชื่อแผนก / สาขา</label>
                <input 
                  type="text" 
                  required 
                  placeholder="เช่น บัญชี, HR, สาขาเชียงใหม่"
                  value={deptName} 
                  onChange={e => setDeptName(e.target.value)} 
                  className="!w-full !border !border-slate-300 dark:!border-slate-700 !rounded-xl !p-4 !bg-slate-50 dark:!bg-[#0b101e] outline-none focus:!border-blue-500 focus:!ring-2 focus:!ring-blue-500/20 transition-all" 
                />
              </div>

              <div className="!mt-4 !flex !justify-end !gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="!px-5 !py-2.5 !bg-slate-200 dark:!bg-slate-800 !text-slate-700 dark:!text-slate-300 !rounded-xl !font-bold hover:!bg-slate-300 dark:hover:!bg-slate-700 transition-colors">ยกเลิก</button>
                <button type="submit" className="!px-5 !py-2.5 !bg-blue-600 !text-white !rounded-xl !font-bold hover:!bg-blue-700 transition-all">บันทึกข้อมูล</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}