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
  const { count: pendingAlat } = await supabase
    .from('jadwal_reservasi')
    .select('*', { count: 'exact', head: true })
    .eq('status_reservasi', 'Menunggu Persetujuan')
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

  // Hitung Layanan Administrasi (K3, Lembur, Perpanjangan, Bebas Lab)
  const { count: pendingK3 } = await supabase
    .from('laporan_k3')
    .select('*', { count: 'exact', head: true })
    .or('status_laporan.is.null,status_laporan.eq.Baru,status_laporan.eq.Menunggu Tindakan');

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
  const totalLayanan = (pendingK3 || 0) + (pendingLembur || 0) + (pendingPerpanjangan || 0) + (pendingBebasLab || 0);

  // 3. Data menu admin beserta injeksi notifikasi
  const adminMenus = [
    {
      title: 'Manajemen Reservasi',
      desc: 'Tinjau dan proses pengajuan penggunaan instrumen dari periset.',
      href: '/admin/reservasi',
      alertCount: pendingAlat || 0,
      icon: (
        <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      color: 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900/50'
    },
    {
      title: 'Katalog Alat',
      desc: 'Tambah, edit, atau hapus data instrumen laboratorium.',
      href: '/admin/katalog',
      alertCount: 0,
      icon: (
        <svg className="w-8 h-8 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      color: 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-900/50'
    },
    {
      title: 'Manajemen Inventaris',
      desc: 'Kelola stok bahan habis pakai dan proses permintaan fasilitas lab.',
      href: '/admin/inventaris',
      alertCount: pendingInventaris || 0,
      icon: (
        <svg className="w-8 h-8 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      color: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/50'
    },
    {
      title: 'Layanan Administrasi',
      desc: 'Kelola izin lembur, perpanjangan riset, bebas lab, dan K3.',
      href: '/admin/layanan',
      alertCount: totalLayanan,
      icon: (
        <svg className="w-8 h-8 text-rose-600 dark:text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      color: 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/50'
    },
    {
      title: 'Verifikasi Pengguna',
      desc: 'Aktivasi akun periset tamu atau mahasiswa eksternal.',
      href: '/admin/users',
      alertCount: pendingUser || 0,
      icon: (
        <svg className="w-8 h-8 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      color: 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-900/50'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      {/* HEADER DENGAN TOMBOL NAVIGASI KE DASBOR PERISET */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
            Pusat Kendali Admin
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">
            Kelola seluruh aspek operasional ORPPLabGK dari satu tempat.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link 
            href="/dashboard" 
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 shadow-sm"
          >
            <span>🔬</span> Ke Dasbor Periset &rarr;
          </Link>
        </div>
      </div>

      {/* GRID MENU ADMIN */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {adminMenus.map((menu) => (
          <Link 
            key={menu.title} 
            href={menu.href}
            className="relative group bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-300 flex flex-col h-full"
          >
            {/* LENCANA NOTIFIKASI */}
            {menu.alertCount > 0 && (
              <div className="absolute -top-3 -right-3 bg-red-500 text-white text-xs font-bold min-w-[28px] h-7 px-2 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-slate-900 animate-pulse transition-colors">
                {menu.alertCount}
              </div>
            )}

            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border mb-6 ${menu.color} group-hover:scale-105 transition-all duration-300`}>
              {menu.icon}
            </div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2 transition-colors">{menu.title}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed flex-grow transition-colors">{menu.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}