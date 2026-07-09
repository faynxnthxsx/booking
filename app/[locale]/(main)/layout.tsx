import Navbar from '../components/Navbar';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      {/* pb-24 กันเนื้อหาโดน mobile bottom nav (fixed) บังด้านล่าง — desktop nav ไม่ fixed เลยไม่ต้องกัน */}
      <main className="w-full min-h-screen pb-24 md:pb-0">
        {children}
      </main>
    </>
  );
}