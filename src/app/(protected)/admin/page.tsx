// src/app/(protected)/admin/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function AdminDashboardHub() {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

// 2. AMBIL JUMLAH (COUNT) DATA YANG MENUNGGU PERSETUJUAN
  
  // 2. AMBIL JUMLAH (COUNT) DATA YANG MENUNGGU PERSETUJUAN
  
  const { count: pendingAlat } = await supabase
    .from('jadwal_reservasi')
    .select('*', { count: 'exact', head: true })
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);

  const { count: pendingInventaris } = await supabase
    .from('pengajuan_inventaris')
    .select('*, katalog_inventaris!inner(kategori_kepemilikan)', { count: 'exact', head: true })
    .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
    .eq('persetujuan_pemilik', 'Menunggu');

  const { count: pendingUser } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('status_akun', 'Menunggu Verifikasi Admin');

  // Hitung Layanan Administrasi (Lembur, Perpanjangan, Bebas Lab)
  const { count: pendingLembur } = await supabase
    .from('pengajuan_lembur')
    .select('*', { count: 'exact', head: true })
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);

  const { count: pendingPerpanjangan } = await supabase
    .from('pengajuan_perpanjangan')
    .select('*', { count: 'exact', head: true })
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);

  const { count: pendingBebasLab } = await supabase
    .from('pengajuan_bebas_lab')
    .select('*', { count: 'exact', head: true })
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu']);

  // Total Notifikasi Layanan Administrasi
  const totalLayanan = (pendingLembur || 0) + (pendingPerpanjangan || 0) + (pendingBebasLab || 0);

  // 3. Data menu admin beserta injeksi notifikasi
  const adminMenus = [
    {
      title: 'Manajemen Reservasi',
      desc: 'Tinjau dan proses pengajuan penggunaan instrumen dari peneliti.',
      href: '/admin/reservasi',
      alertCount: pendingAlat || 0, // Injeksi jumlah pending
      icon: (
        <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      color: 'bg-blue-50 border-blue-100'
    },
    {
      title: 'Katalog Alat',
      desc: 'Tambah, edit, atau hapus data instrumen laboratorium.',
      href: '/admin/katalog',
      alertCount: 0, // Katalog alat tidak butuh alert persetujuan
      icon: (
        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      color: 'bg-indigo-50 border-indigo-100'
    },
    {
      title: 'Manajemen Inventaris',
      desc: 'Kelola stok bahan habis pakai dan proses permintaan fasilitas lab.',
      href: '/admin/inventaris',
      alertCount: pendingInventaris || 0, // Injeksi jumlah pending
      icon: (
        <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      color: 'bg-emerald-50 border-emerald-100'
    },

    {
      title: 'Layanan Administrasi',
      desc: 'Kelola izin lembur, perpanjangan riset, bebas lab, dan K3.',
      href: '/admin/layanan',
      alertCount: totalLayanan, // Menggunakan total kalkulasi 3 layanan
      icon: (
        <svg className="w-8 h-8 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      color: 'bg-rose-50 border-rose-100'
    },
    
    {
      title: 'Verifikasi Pengguna',
      desc: 'Aktivasi akun peneliti tamu atau mahasiswa eksternal.',
      href: '/admin/users',
      alertCount: pendingUser || 0, // Injeksi jumlah pending
      icon: (
        <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      color: 'bg-amber-50 border-amber-100'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Pusat Kendali Admin</h1>
        <p className="text-slate-500 mt-2">Kelola seluruh aspek operasional PRTPP Lab dari satu tempat.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {adminMenus.map((menu) => (
          <Link 
            key={menu.title} 
            href={menu.href}
            // Tambahkan "relative" di className pembungkus agar lencana (badge) berada pada tempatnya
            className="relative group bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col h-full"
          >
            {/* INJEKSI LENCANA NOTIFIKASI */}
            {menu.alertCount > 0 && (
              <div className="absolute -top-3 -right-3 bg-red-500 text-white text-xs font-bold min-w-[28px] h-7 px-2 rounded-full flex items-center justify-center shadow-lg border-2 border-white animate-pulse">
                {menu.alertCount}
              </div>
            )}

            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border mb-6 ${menu.color} group-hover:scale-105 transition-transform`}>
              {menu.icon}
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-2">{menu.title}</h2>
            <p className="text-sm text-slate-500 leading-relaxed flex-grow">{menu.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}