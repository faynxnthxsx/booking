'use client';

import { useState, useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { createBrowserClient } from '@supabase/ssr';
import { Package, Plus, Edit, Trash2, X, ChevronDown, Upload, ImageOff } from 'lucide-react';

export default function AdminEquipmentPage() {
  const locale = useLocale();
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // State สำหรับ Modal เพิ่ม/แก้ไข
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // State เก็บข้อมูลฟอร์ม
  const [formData, setFormData] = useState({
    id: '', title: '', description: '', category: 'Laptop', status: 'AVAILABLE', image_url: '', max_days: 7
  });

  // 🟢 State สำหรับอัปโหลดรูป (แทนการกรอกลิงก์เอง)
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // 🟢 ดึงข้อมูลจาก Supabase โดยตรง
  const fetchEquipment = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('equipment')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error(error);
      alert('ดึงข้อมูลล้มเหลว');
    } else {
      setEquipment(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEquipment();
  }, []);

  // เปิด Modal เพื่อเพิ่มใหม่
  const openAddModal = () => {
    setIsEditing(false);
    setFormData({ id: '', title: '', description: '', category: 'Laptop', status: 'AVAILABLE', image_url: '', max_days: 7 });
    setSelectedImageFile(null);
    setImagePreview('');
    setIsModalOpen(true);
  };

  // เปิด Modal เพื่อแก้ไข
  const openEditModal = (item: any) => {
    setIsEditing(true);
    setFormData({
      id: item.id, title: item.title, description: item.description || '',
      category: item.category, status: item.status, image_url: item.image_url || '', max_days: item.max_days || 7
    });
    setSelectedImageFile(null);
    setImagePreview(item.image_url || '');
    setIsModalOpen(true);
  };

  // 🟢 เลือกรูปแล้วโชว์พรีวิวก่อน ยังไม่อัปโหลดจนกว่าจะกดบันทึก
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // 🟢 กดยืนยันบันทึกข้อมูล (Insert หรือ Update ลง Supabase)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let finalImageUrl = formData.image_url;

      // ถ้าเลือกรูปใหม่ ให้อัปโหลดขึ้น Storage bucket 'equipments' ก่อน
      if (selectedImageFile) {
        setIsUploadingImage(true);
        const fileExt = selectedImageFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('equipments')
          .upload(fileName, selectedImageFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage.from('equipments').getPublicUrl(fileName);
        finalImageUrl = publicUrlData.publicUrl;
        setIsUploadingImage(false);
      }

      const dataToSave = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        status: formData.status,
        image_url: finalImageUrl || 'https://placehold.co/400x300?text=No+Image',
        max_days: formData.max_days
      };

      if (isEditing) {
        // ✏️ โหมดแก้ไข (Update)
        const { error } = await supabase
          .from('equipment')
          .update(dataToSave)
          .eq('id', formData.id);
        if (error) throw error;
      } else {
        // 📦 โหมดเพิ่มใหม่ (Insert)
        const { error } = await supabase
          .from('equipment')
          .insert([dataToSave]);
        if (error) throw error;
      }
      
      setIsModalOpen(false);
      fetchEquipment(); // รีเฟรชตาราง
      alert(locale === 'en' ? 'Saved successfully!' : 'บันทึกข้อมูลสำเร็จ!');
    } catch (error: any) {
      alert(`Error saving data: ${error.message}`);
    } finally {
      setIsSubmitting(false);
      setIsUploadingImage(false);
    }
  };

  // 🟢 กดปุ่มลบ (Delete ออกจาก Supabase)
  const handleDelete = async (id: string, title: string) => {
    if (!confirm(locale === 'en' ? `Delete "${title}"?` : `คุณแน่ใจหรือไม่ที่จะลบ "${title}"? (ลบแล้วกู้คืนไม่ได้)`)) return;
    
    try {
      const { error } = await supabase
        .from('equipment')
        .delete()
        .eq('id', id);

      if (error) throw error;

      fetchEquipment();
      alert(locale === 'en' ? 'Deleted successfully' : 'ลบข้อมูลสำเร็จ');
    } catch (error: any) {
      alert(`ไม่สามารถลบได้: ${error.message} (อาจมีการผูกข้อมูลการยืมไว้)`);
    }
  };

  return (
    <div className="!w-full !min-h-screen !bg-slate-50 dark:!bg-[#060913] !pb-24 !pt-24 !px-6 !font-sans">
      <div className="!max-w-[1200px] !mx-auto !flex !flex-col !gap-8">
        
        {/* Header */}
        <div className="!flex !flex-col sm:!flex-row !justify-between !items-start sm:!items-center !gap-4 !bg-white dark:!bg-[#15192b] !p-6 !rounded-3xl !border !border-slate-200 dark:!border-white/5 !shadow-sm">
          <div>
            <h1 className="!text-2xl !font-black !text-slate-900 dark:!text-white !flex !items-center !gap-3">
              <Package className="!text-blue-500" />
              Admin: Equipment
            </h1>
            <p className="!text-sm !text-slate-500 dark:!text-slate-400 !mt-1">จัดการเพิ่ม ลบ แก้ไข รายการอุปกรณ์ในสต็อก</p>
          </div>
          
          <button onClick={openAddModal} className="!flex !items-center !gap-2 !bg-blue-600 hover:!bg-blue-700 !text-white !px-6 !py-3 !rounded-xl !font-bold !transition-all !shadow-lg !shadow-blue-500/30 active:!scale-95">
            <Plus size={20} />
            เพิ่มอุปกรณ์ใหม่
          </button>
        </div>

        {/* ตารางข้อมูล */}
        <div className="!bg-white dark:!bg-[#15192b] !border !border-slate-200 dark:!border-slate-800 !rounded-2xl !overflow-x-auto !shadow-sm">
          {loading ? (
            <div className="!p-12 !text-center !text-slate-500 !font-bold animate-pulse">กำลังโหลดข้อมูล...</div>
          ) : (
            <table className="!w-full !text-left !border-collapse !whitespace-nowrap">
              <thead>
                <tr className="!bg-slate-50 dark:!bg-[#0b101e] !border-b !border-slate-200 dark:!border-slate-800">
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">รูปภาพ</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">ชื่ออุปกรณ์</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">หมวดหมู่</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">โควตา (วัน)</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase">สถานะ</th>
                  <th className="!px-6 !py-4 !text-xs !font-bold !text-slate-500 !uppercase !text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="!divide-y !divide-slate-100 dark:!divide-slate-800/50">
                {equipment.length === 0 ? (
                  <tr><td colSpan={6} className="!p-8 !text-center !text-slate-500">ไม่มีอุปกรณ์ในระบบ</td></tr>
                ) : (
                  equipment.map((item) => (
                    <tr key={item.id} className="hover:!bg-slate-50 dark:hover:!bg-slate-800/30 group !transition-colors">
                      <td className="!px-6 !py-3">
                        <img src={item.image_url || 'https://placehold.co/100x100?text=No+Img'} alt="img" className="!w-12 !h-12 !object-cover !rounded-lg !border dark:!border-slate-700" />
                      </td>
                      <td className="!px-6 !py-3">
                        <div className="!font-bold !text-slate-800 dark:!text-white">{item.title}</div>
                        <div className="!text-xs !text-slate-500 !truncate !max-w-[200px]">{item.description || '-'}</div>
                      </td>
                      <td className="!px-6 !py-3">
                        <span className="!px-3 !py-1 !bg-slate-100 dark:!bg-slate-800 !text-slate-600 dark:!text-slate-300 !text-xs !font-bold !rounded-md">{item.category}</span>
                      </td>
                      <td className="!px-6 !py-3 !font-mono !text-sm !text-slate-600 dark:!text-slate-400">{item.max_days} วัน</td>
                      <td className="!px-6 !py-3">
                        <span className={`!px-2.5 !py-1 !text-[10px] !font-bold !uppercase !rounded-md !border ${
                          item.status === 'AVAILABLE' ? '!bg-cyan-100 !text-cyan-700 !border-cyan-200 dark:!bg-cyan-500/20 dark:!border-cyan-500/30 dark:!text-cyan-400' : 
                          item.status === 'BROKEN' ? '!bg-red-100 !text-red-700 !border-red-200 dark:!bg-red-500/20 dark:!border-red-500/30 dark:!text-red-400' : 
                          '!bg-amber-100 !text-amber-700 !border-amber-200 dark:!bg-amber-500/20 dark:!border-amber-500/30 dark:!text-amber-400'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="!px-6 !py-3 !text-right">
                        <div className="!flex !items-center !justify-end !gap-2 !opacity-100 md:!opacity-0 md:group-hover:!opacity-100 !transition-opacity">
                          <button onClick={() => openEditModal(item)} className="!p-2 !text-slate-400 hover:!text-blue-500 !transition-colors !bg-slate-100 dark:!bg-slate-800 !rounded-lg"><Edit size={16} /></button>
                          <button onClick={() => handleDelete(item.id, item.title)} className="!p-2 !text-slate-400 hover:!text-red-500 !transition-colors !bg-slate-100 dark:!bg-slate-800 !rounded-lg"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 🟢 Modal ฟอร์ม เพิ่ม/แก้ไข */}
      {isModalOpen && (
        <div className="!fixed !inset-0 !z-50 !flex !items-center !justify-center !p-4 !bg-black/60 !backdrop-blur-sm !overflow-y-auto">
          <div className="!bg-white dark:!bg-[#15192b] !rounded-3xl !w-full !max-w-lg !shadow-2xl !relative !border !border-slate-200 dark:!border-slate-800 !my-8 !animate-in !zoom-in-95">
            
            <div className="!flex !justify-between !items-center !p-6 !border-b !border-slate-100 dark:!border-slate-800 !bg-slate-50 dark:!bg-[#0b101e] !rounded-t-3xl">
              <h2 className="!text-xl !font-black !text-slate-900 dark:!text-white">
                {isEditing ? '✏️ แก้ไขข้อมูลอุปกรณ์' : '📦 เพิ่มอุปกรณ์ใหม่'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="!text-slate-400 hover:!text-slate-700 dark:hover:!text-white"><X size={24} /></button>
            </div>

            <form onSubmit={handleSubmit} className="!p-6 !space-y-4">
              
              <div>
                <label className="!block !text-xs !font-bold !text-slate-500 !uppercase !tracking-wide !mb-2">ชื่ออุปกรณ์ <span className="!text-red-500">*</span></label>
                <input type="text" required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-xl !px-4 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white" placeholder="เช่น MacBook Air M2" />
              </div>

              <div className="!grid !grid-cols-2 !gap-4">
                <div>
                  <label className="!block !text-xs !font-bold !text-slate-500 !uppercase !tracking-wide !mb-2">หมวดหมู่ <span className="!text-red-500">*</span></label>
                  <div className="!relative">
                    <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="!w-full !appearance-none !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-xl !pl-4 !pr-10 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !cursor-pointer">
                      <option value="Laptop">Laptop (แล็ปท็อป)</option>
                      <option value="Camera">Camera (กล้อง)</option>
                      <option value="Tablet">Tablet (แท็บเล็ต)</option>
                      <option value="Accessories">Accessories (อุปกรณ์เสริม)</option>
                      <option value="Other">Other (อื่นๆ)</option>
                    </select>
                    <ChevronDown size={16} className="!pointer-events-none !absolute !right-3 !top-1/2 !-translate-y-1/2 !text-slate-400" />
                  </div>
                </div>
                <div>
                  <label className="!block !text-xs !font-bold !text-slate-500 !uppercase !tracking-wide !mb-2">โควตายืม (วัน) <span className="!text-red-500">*</span></label>
                  <input type="number" min="1" max="30" required value={formData.max_days} onChange={(e) => setFormData({...formData, max_days: parseInt(e.target.value)})} className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-xl !px-4 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white" />
                </div>
              </div>

              <div className="!grid !grid-cols-2 !gap-4">
                <div className="!col-span-2">
                  <label className="!block !text-xs !font-bold !text-slate-500 !uppercase !tracking-wide !mb-2">สถานะ *</label>
                  <div className="!relative">
                    <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="!w-full !appearance-none !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-xl !pl-4 !pr-10 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !cursor-pointer">
                      <option value="AVAILABLE">AVAILABLE (พร้อมใช้งาน)</option>
                      <option value="MAINTENANCE">MAINTENANCE (ส่งซ่อม)</option>
                      <option value="BROKEN">BROKEN (ชำรุด/สูญหาย)</option>
                    </select>
                    <ChevronDown size={16} className="!pointer-events-none !absolute !right-3 !top-1/2 !-translate-y-1/2 !text-slate-400" />
                  </div>
                </div>
              </div>

              <div>
                <label className="!block !text-xs !font-bold !text-slate-500 !uppercase !tracking-wide !mb-2">รูปภาพ</label>
                <input type="file" ref={imageInputRef} onChange={handleImageChange} accept="image/*" className="!hidden" />
                <div
                  onClick={() => imageInputRef.current?.click()}
                  className="!relative !w-full !h-40 !bg-slate-50 dark:!bg-[#0b101e] !border-2 !border-dashed !border-slate-200 dark:!border-slate-700 !rounded-xl !flex !items-center !justify-center !overflow-hidden !cursor-pointer hover:!border-blue-500 !transition-colors !group"
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} alt="preview" className="!w-full !h-full !object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      <div className="!absolute !inset-0 !bg-black/50 !opacity-0 group-hover:!opacity-100 !transition-opacity !flex !flex-col !items-center !justify-center !gap-1 !text-white">
                        <Upload size={20} />
                        <span className="!text-xs !font-bold">{locale === 'en' ? 'Change image' : 'เปลี่ยนรูป'}</span>
                      </div>
                    </>
                  ) : (
                    <div className="!flex !flex-col !items-center !gap-2 !text-slate-400">
                      <ImageOff size={24} />
                      <span className="!text-xs !font-bold">{locale === 'en' ? 'Click to upload an image' : 'คลิกเพื่ออัปโหลดรูปภาพ'}</span>
                    </div>
                  )}
                </div>
                {isUploadingImage && <p className="!text-xs !text-blue-500 !font-bold !mt-2">{locale === 'en' ? 'Uploading image...' : 'กำลังอัปโหลดรูป...'}</p>}
              </div>

              <div>
                <label className="!block !text-xs !font-bold !text-slate-500 !uppercase !tracking-wide !mb-2">คำอธิบาย</label>
                <textarea rows={3} value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="!w-full !bg-slate-50 dark:!bg-[#0b101e] !border !border-slate-200 dark:!border-slate-700 !rounded-xl !px-4 !py-3 !text-sm !outline-none focus:!border-blue-500 dark:!text-white !resize-none" placeholder="รายละเอียดสเปก หรือหมายเหตุเพิ่มเติม..."></textarea>
              </div>

              <div className="!pt-4 !flex !gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="!flex-1 !py-4 !bg-slate-100 dark:!bg-slate-800 hover:!bg-slate-200 dark:hover:!bg-slate-700 !text-slate-700 dark:!text-slate-300 !rounded-xl !font-bold !transition-colors">ยกเลิก</button>
                <button type="submit" disabled={isSubmitting} className="!flex-1 !py-4 !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-xl !font-black !tracking-widest !uppercase !transition-all !shadow-lg disabled:!opacity-50">
                  {isSubmitting ? 'กำลังบันทึก...' : (isEditing ? 'อัปเดตข้อมูล' : 'บันทึกอุปกรณ์')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}