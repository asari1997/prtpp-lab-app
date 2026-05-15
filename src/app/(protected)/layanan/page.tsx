// src/app/(protected)/layanan/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export const metadata = { title: 'Layanan Administrasi - PRTPP Lab' };

export default async function LayananPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // PERUBAHAN: Tambahkan lulus_k3 pada select query
  const { data: profile } = await supabase
    .from('profiles')
    .select('tipe_user, nama_lengkap, lulus_k3') 
    .eq('id', user.id)
    .single();

  const isInternal = profile?.tipe_user?.toLowerCase().includes('internal');
  const hasLulusK3 = profile?.lulus_k3;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-24">
      {/* HEADER */}
      <div className="mb-10 text-center md:text-left">
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight">Layanan Administrasi & K3</h1>
        <p className="text-slate-500 mt-2 max-w-2xl">
          Pusat layanan surat menyurat, perizinan operasional di luar jam kerja, hingga pelaporan insiden keselamatan laboratorium PRTPP.
        </p>
      </div>

      {/* LAYANAN SIAGA (DARURAT) - MUNCUL UNTUK SEMUA USER */}
      <div className="mb-12">
        <Link href="/layanan/lapor-k3" className="block bg-red-50 hover:bg-red-100 border border-red-200 p-6 rounded-3xl transition-all group">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-red-100 group-hover:bg-red-200 text-red-600 rounded-2xl flex items-center justify-center transition-colors">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-red-700">Pelaporan Insiden K3 (Incident Report)</h2>
              <p className="text-sm text-red-600/80 mt-1">Lapor cepat jika terjadi tumpahan bahan kimia, alat pecah, atau kondisi berbahaya lainnya. <span className="font-bold underline">Klik di sini.</span></p>
            </div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        {/* KOLOM KIRI: ALUR PENELITI EKSTERNAL */}
        <section className={`relative ${isInternal ? 'opacity-60 grayscale hover:grayscale-0 transition-all duration-500' : ''}`}>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Alur Peneliti Eksternal</h2>
            <p className="text-sm text-slate-500 mt-1">Tahapan administrasi wajib bagi mahasiswa dan peneliti tamu.</p>
          </div>

          {/* Timeline UI */}
          <div className="relative border-l-2 border-slate-200 ml-6 pl-8 space-y-10">
            
            {/* Step 1: Pra-Riset */}
            <div className="relative">
              {/* Ubah warna indikator titik timeline jika sudah lulus */}
              <span className={`absolute -left-[43px] top-1 w-5 h-5 ${hasLulusK3 ? 'bg-emerald-500' : 'bg-blue-600'} rounded-full ring-4 ring-white`}></span>
              <span className={`text-[10px] font-bold ${hasLulusK3 ? 'text-emerald-600' : 'text-blue-600'} uppercase tracking-widest mb-1 block`}>Tahap 1: Pra-Riset</span>
              
              {/* PERUBAHAN: Tampilan Card menyesuaikan status lulus */}
              <div className={`bg-white border p-5 rounded-2xl shadow-sm transition ${hasLulusK3 ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 hover:border-blue-300 group cursor-pointer'}`}>
                <div className="flex justify-between items-start mb-1">
                  <h3 className={`font-bold text-lg ${hasLulusK3 ? 'text-emerald-800' : 'text-slate-800 group-hover:text-blue-600'}`}>Induksi Keselamatan (K3)</h3>
                  {hasLulusK3 && <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-1 rounded font-bold uppercase">Selesai</span>}
                </div>
                <p className="text-xs text-slate-500 mb-3">Syarat mutlak sebelum memulai aktivitas lab. Berisi panduan alat pelindung diri dan tata tertib.</p>
                
                {hasLulusK3 ? (
                  <div className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-2 rounded-lg inline-flex items-center gap-1.5 border border-emerald-200 cursor-not-allowed">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                    Telah Tersertifikasi
                  </div>
                ) : (
                  <Link href="/layanan/induksi" className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg inline-block hover:bg-blue-100 transition-colors">
                    Ikuti Induksi &rarr;
                  </Link>
                )}
              </div>
            </div>

            {/* Step 2: Pelaksanaan */}
            <div className="relative">
              <span className="absolute -left-[43px] top-1 w-5 h-5 bg-amber-500 rounded-full ring-4 ring-white"></span>
              <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1 block">Tahap 2: Selama Riset</span>
              <div className="grid grid-cols-1 gap-4">
                <Link href="/layanan/lembur" className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:border-amber-300 transition group block">
                  <h3 className="font-bold text-slate-800 mb-1 group-hover:text-amber-600">Pengajuan Lembur</h3>
                  <p className="text-xs text-slate-500">Izin bekerja di laboratorium PRTPP melewati pukul 16.00 WIB atau pada hari libur.</p>
                </Link>
                <Link href="/layanan/perpanjangan" className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:border-amber-300 transition group block">
                  <h3 className="font-bold text-slate-800 mb-1 group-hover:text-amber-600">Perpanjangan Riset</h3>
                  <p className="text-xs text-slate-500">Ajukan perpanjangan jika waktu riset Anda hampir habis namun pengambilan data belum selesai.</p>
                </Link>
              </div>
            </div>

            {/* Step 3: Pasca-Riset */}
            <div className="relative">
              <span className="absolute -left-[43px] top-1 w-5 h-5 bg-emerald-500 rounded-full ring-4 ring-white"></span>
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1 block">Tahap 3: Pasca-Riset</span>
              <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:border-emerald-300 transition group cursor-pointer">
                <h3 className="font-bold text-slate-800 text-lg mb-1 group-hover:text-emerald-600">Surat Bebas Lab</h3>
                <p className="text-xs text-slate-500 mb-3">Verifikasi pengembalian alat, sisa bahan, dan loker untuk mendapatkan surat keterangan selesai riset.</p>
                <Link href="/layanan/bebas-lab" className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg inline-block">Ajukan Bebas Lab &rarr;</Link>
              </div>
            </div>

          </div>
        </section>

        {/* KOLOM KANAN: LAYANAN INTERNAL & PINTASAN */}
        <section className={`bg-slate-50 p-8 rounded-3xl border ${isInternal ? 'border-emerald-200 ring-4 ring-emerald-50' : 'border-slate-200'}`}>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              Layanan Internal BRIN
              {isInternal && <span className="bg-emerald-100 text-emerald-700 text-[10px] px-2 py-1 rounded uppercase tracking-widest">Akses Anda</span>}
            </h2>
            <p className="text-sm text-slate-500 mt-1">Pintasan administrasi untuk peneliti internal.</p>
          </div>

          <div className="space-y-4">
            <Link href="/layanan/lembur" className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-md transition group">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
              <div>
                <h3 className="font-bold text-slate-800 group-hover:text-emerald-700">Notifikasi Lembur Internal</h3>
                <p className="text-xs text-slate-500">Pemberitahuan kepada Admin jika Anda menggunakan alat melebihi jam operasional normal.</p>
              </div>
            </Link>

            {/* Ruang untuk layanan tambahan di masa depan, misal Gate Pass */}
            <div className="flex items-center gap-4 bg-white/50 p-4 rounded-2xl border border-dashed border-slate-300">
              <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"></path></svg>
              </div>
              <div>
                <h3 className="font-bold text-slate-500">Gate Pass Keluar/Masuk Barang</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Segera Hadir</p>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}