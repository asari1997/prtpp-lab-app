// src/app/(public)/layanan/page.tsx
import { createClient } from '../../../lib/supabase/server';
import Link from 'next/link';
import KuotaBimbinganViewer from './KuotaBimbinganViewer'; // <-- Import komponen baru
import { MessageCircle } from 'lucide-react'; //

export const metadata = { title: 'Pusat Informasi - ORPPLabGK' };

export default async function LayananPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Pengecekan Profil secara aman
  let isInternal = false;
  let hasLulusK3 = false;

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('tipe_user, nama_lengkap, lulus_k3') 
      .eq('id', user.id)
      .single();

    isInternal = profile?.tipe_user?.toLowerCase().includes('internal') || false;
    hasLulusK3 = profile?.lulus_k3 || false;
  }

  // =========================================================================
  // 2. LOGIKA PENARIKAN DATA DISTRIBUSI KUOTA
  // =========================================================================
  const { data: activeUsers } = await supabase
    .from('profiles')
    .select('id, nama_lengkap, tipe_user, asal_kelris, host_id, status_akun')
    .eq('status_akun', 'Aktif'); 
    
  const { data: allKuota } = await supabase.from('kuota_kelris').select('*');
  
  // Konversi data Kuota menjadi plain object agar bisa di-pass ke Client Component
  const kuotaObjForClient: Record<string, any> = {};
  allKuota?.forEach(k => {
    kuotaObjForClient[k.nama_kelris] = k;
  });

  type HostInfo = { id: string; nama: string; menteesCount: number };
  type KelrisInfo = { nama: string; internalCount: number; eksternalCount: number; hosts: HostInfo[] };
  
  const kelrisMap: Record<string, KelrisInfo> = {};
  const usersList = activeUsers || [];

  // Pass 1: Masukkan semua Internal sebagai Host
  usersList.forEach(u => {
    if (u.tipe_user?.toLowerCase().includes('internal')) {
      const kelris = u.asal_kelris || 'Tidak Ditentukan';
      if (!kelrisMap[kelris]) {
        kelrisMap[kelris] = { nama: kelris, internalCount: 0, eksternalCount: 0, hosts: [] };
      }
      kelrisMap[kelris].internalCount++;
      kelrisMap[kelris].hosts.push({ id: u.id, nama: u.nama_lengkap, menteesCount: 0 });
    }
  });

  // Pass 2: Petakan Mahasiswa/Eksternal ke Host masing-masing
  usersList.forEach(u => {
    const isEksternal = u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa');
    if (isEksternal && u.host_id) {
      const host = usersList.find(h => h.id === u.host_id);
      if (host) {
        const kelris = host.asal_kelris || 'Tidak Ditentukan';
        if (kelrisMap[kelris]) {
           kelrisMap[kelris].eksternalCount++;
           const hostInfo = kelrisMap[kelris].hosts.find(h => h.id === u.host_id);
           if (hostInfo) hostInfo.menteesCount++;
        }
      }
    }
  });

  // Urutkan berdasarkan Kelris dengan Internal terbanyak
  const sortedKelris = Object.values(kelrisMap).sort((a, b) => b.internalCount - a.internalCount);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-24 transition-colors duration-300">
      
      {/* HEADER */}
      <div className="mb-10 text-center md:text-left">
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Pusat Informasi & Layanan</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-2xl transition-colors">
          Pusat informasi persyaratan aksesibilitas, layanan surat menyurat, perizinan operasional, hingga ketersediaan kuota bimbingan.
        </p>
      </div>

      {/* LAYANAN SIAGA (DARURAT) */}
      <div className="mb-12">
        <Link href="/layanan/lapor-k3" className="block bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 p-6 rounded-3xl transition-all duration-300 group">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-red-100 dark:bg-red-900/50 group-hover:bg-red-200 dark:group-hover:bg-red-900/70 text-red-600 dark:text-red-400 rounded-2xl flex items-center justify-center transition-colors">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-red-700 dark:text-red-400 transition-colors">Pelaporan Insiden K3 (Incident Report)</h2>
              <p className="text-sm text-red-600/80 dark:text-red-400/80 mt-1 transition-colors">Lapor cepat jika terjadi tumpahan bahan kimia, alat pecah, atau kondisi berbahaya lainnya. <span className="font-bold underline">Klik di sini.</span></p>
            </div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        {/* KOLOM KIRI: ALUR PENELITI EKSTERNAL */}
        <section className={`relative transition-all duration-500 ${isInternal ? 'opacity-50 grayscale pointer-events-none select-none' : ''}`}>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 transition-colors">Alur Periset Eksternal</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 transition-colors">Tahapan persyaratan dan administrasi bagi mahasiswa dan periset tamu.</p>
          </div>

          <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-6 pl-8 space-y-10 transition-colors">
            
            {/* Step 1: Pra-Riset */}
            <div className="relative">
              <span className={`absolute -left-[43px] top-1 w-5 h-5 rounded-full ring-4 ring-white dark:ring-slate-950 transition-colors ${hasLulusK3 ? 'bg-emerald-500 dark:bg-emerald-600' : 'bg-blue-600 dark:bg-blue-500'}`}></span>
              <span className={`text-[10px] font-bold uppercase tracking-widest mb-1 block transition-colors ${hasLulusK3 ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>Tahap 1: Pra-Riset</span>
              
              <div className={`border p-5 rounded-2xl shadow-sm transition-all duration-300 ${hasLulusK3 ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-900/10' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}>
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 mb-2 transition-colors">Persyaratan Aksesibilitas</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 transition-colors">Sebelum dapat memesan instrumen, pastikan Anda telah menyelesaikan tahap pendaftaran melalui ELSA dan melengkapi berkas administrasi berikut:</p>
                
                <div className="space-y-3 mb-5">
                  <a href="https://short-url.cc/1uph5" target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    <span className="mt-0.5">📄</span> <span>Surat Penerimaan dari Kepala Pusat Riset (Khusus TA Mandiri)</span>
                  </a>
                  <a href="https://s.brin.go.id/m/NodinMahasiswaNonMBKM" target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    <span className="mt-0.5">📄</span> <span>Pengajuan Nodin MT (Khusus TA Mandiri)</span>
                  </a>
                  <a href="https://sites.google.com/view/aksesibilitas-laboratorium-26/home" target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    <span className="mt-0.5">🔗</span> <span>Formulir Aksesibilitas Laboratorium Terpadu</span>
                  </a>
                  <a href="https://bit.ly/pendataansiswapenelitian" target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    <span className="mt-0.5">📝</span> <span>Pendaftaran Jadwal Induksi Lab Offline</span>
                  </a>
                  <p className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <span className="mt-0.5">🪪</span> <span>Pembuatan Nametag / ID Card (Dilakukan di Front Office)</span>
                  </p>
                </div>

                <hr className="border-slate-100 dark:border-slate-800 mb-4" />

                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">Induksi Keselamatan K3 (Online)</h4>
                  {hasLulusK3 && <span className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-[10px] px-2 py-1 rounded font-bold uppercase transition-colors">Lulus</span>}
                </div>
                
                {hasLulusK3 ? (
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 px-3 py-2 rounded-lg inline-flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-900/50 cursor-not-allowed transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                    Sertifikat Aktif
                  </div>
                ) : (
                  <Link href="/layanan/induksi" className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 px-4 py-2 rounded-lg inline-block transition-colors shadow-sm">
                    Mulai Tes K3 Online &rarr;
                  </Link>
                )}
              </div>
            </div>

            {/* Step 2: Pelaksanaan */}
            <div className="relative">
              <span className="absolute -left-[43px] top-1 w-5 h-5 bg-amber-500 dark:bg-amber-600 rounded-full ring-4 ring-white dark:ring-slate-950 transition-colors"></span>
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500 uppercase tracking-widest mb-1 block transition-colors">Tahap 2: Selama Riset</span>
              <div className="grid grid-cols-1 gap-4">
                <Link href="/layanan/lembur" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm hover:border-amber-300 dark:hover:border-amber-700/50 transition-all duration-300 group block">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-1 group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">Pengajuan Lembur</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">Izin bekerja di Laboratorium Proses Pangan ORPP Gunungkidul melewati pukul 16.00 WIB atau pada hari libur.</p>
                </Link>
                <Link href="/layanan/perpanjangan" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm hover:border-amber-300 dark:hover:border-amber-700/50 transition-all duration-300 group block">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-1 group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">Perpanjangan Riset</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">Ajukan perpanjangan jika waktu riset Anda hampir habis namun pengambilan data belum selesai.</p>
                </Link>
              </div>
            </div>

            {/* Step 3: Pasca-Riset */}
            <div className="relative">
              <span className="absolute -left-[43px] top-1 w-5 h-5 bg-emerald-500 dark:bg-emerald-600 rounded-full ring-4 ring-white dark:ring-slate-950 transition-colors"></span>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-widest mb-1 block transition-colors">Tahap 3: Pasca-Riset</span>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm hover:border-emerald-300 dark:hover:border-emerald-700/50 transition-all duration-300 group cursor-pointer">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg mb-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors">Surat Bebas Lab</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 transition-colors">Verifikasi pengembalian alat, sisa bahan, dan loker untuk mendapatkan surat keterangan selesai riset.</p>
                <Link href="/layanan/bebas-lab" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1.5 rounded-lg inline-block transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-900/50">Ajukan Bebas Lab &rarr;</Link>
              </div>
            </div>

          </div>
        </section>

        {/* KOLOM KANAN: LAYANAN INTERNAL & KETERSEDIAAN KUOTA */}
        <div className="flex flex-col gap-12">
          
          <section className={`bg-slate-50 dark:bg-slate-900/50 p-8 rounded-3xl border transition-colors duration-300 ${isInternal ? 'border-emerald-200 dark:border-emerald-900/50 ring-4 ring-emerald-50 dark:ring-emerald-900/20' : 'border-slate-200 dark:border-slate-800'}`}>
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors">
                Layanan Internal BRIN
                {isInternal && <span className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-[10px] px-2 py-1 rounded uppercase tracking-widest transition-colors">Akses Anda</span>}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 transition-colors">Pintasan administrasi untuk periset internal.</p>
            </div>

            <div className="space-y-4">
              <Link href="/layanan/lembur" className="flex items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700/50 hover:shadow-md transition-all duration-300 group">
                <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white dark:group-hover:bg-emerald-500 dark:group-hover:text-white transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">Notifikasi Lembur Internal</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">Pemberitahuan kepada Admin jika Anda menggunakan alat melebihi jam operasional normal.</p>
                </div>
              </Link>

              <div className="flex items-center gap-4 bg-white/50 dark:bg-slate-900/50 p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
                <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl flex items-center justify-center transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"></path></svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-500 dark:text-slate-400 transition-colors">Gate Pass Keluar/Masuk Barang</h3>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest mt-1 transition-colors">Segera Hadir</p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION VIEWER KUOTA (NEW CLEAN UI) */}
          <section>
             <KuotaBimbinganViewer kelrisData={sortedKelris} kuotaData={kuotaObjForClient} />
          </section>

        </div>
      </div>

    </div>
  );
}