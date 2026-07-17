// src/app/(protected)/admin/layanan/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import LemburActionButtons from '../../dashboard/LemburActionButtons';
import PerpanjanganActionButtons from '../../dashboard/PerpanjanganActionButtons';
import BebasLabActionButtons from '../../dashboard/BebasLabActionButtons';
import K3ActionButtons from './K3ActionButtons';

export const metadata = { title: 'Manajemen Layanan Admin - PRTPP' };

export default async function AdminLayananPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Proteksi Halaman Admin
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // Simpan role pengguna saat ini untuk filter UI di bawah
  const userRole = profile?.role;

  // 2. Ambil Ajuan Lembur
  const { data: ajuanLembur } = await supabase
    .from('pengajuan_lembur')
    .select('*, profiles!user_id(nama_lengkap, instansi, tipe_user)')
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu'])
    .order('tanggal_lembur', { ascending: true });

  // 3. Ambil Ajuan Perpanjangan
  const { data: ajuanPerpanjangan } = await supabase
    .from('pengajuan_perpanjangan')
    .select('*, profiles!user_id(nama_lengkap, instansi, tipe_user)')
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu'])
    .order('created_at', { ascending: true });

  // 4. Ambil Ajuan Bebas Lab
  const { data: ajuanBebasLab } = await supabase
    .from('pengajuan_bebas_lab')
    .select('*, profiles!user_id(nama_lengkap, instansi)')
    .eq('persetujuan_admin', 'Menunggu')
    .in('persetujuan_host', ['Disetujui', 'Tidak Perlu'])
    .order('created_at', { ascending: true });

  // 5. Ambil Laporan K3
  const { data: laporanK3, error: errorK3 } = await supabase
    .from('laporan_k3')
    .select('*, profiles!pelapor_id(nama_lengkap, no_hp)')
    .eq('status_laporan', 'Menunggu Tindakan') 
    .order('waktu_kejadian', { ascending: false })
    .limit(10);

  if (errorK3) {
    console.error("🚨 ERROR QUERY LAPORAN K3:", errorK3.message);
  }

  // Helper format tanggal
  const formatTgl = (isoDate: string) => {
    return new Date(isoDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const formatJam = (isoDate: string) => {
    return new Date(isoDate).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-20 transition-colors duration-300">
      <Link href="/admin" className="text-sm font-bold text-rose-600 dark:text-rose-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Kendali
      </Link>

      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Manajemen Layanan & K3</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">Pusat persetujuan administrasi lembur dan pelaporan keselamatan.</p>
      </div>

      {/* SEKSI LAPORAN INSIDEN K3 */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-red-600 dark:bg-red-500 rounded-full animate-pulse"></span>
          Pemantauan Insiden K3
        </h2>

        {laporanK3 && laporanK3.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {laporanK3.map((req: any) => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden flex flex-col hover:shadow-md dark:hover:border-red-900/50 transition-all duration-300">
                <div className="absolute top-0 left-0 w-full h-1 bg-red-500 dark:bg-red-600"></div>
                
                <div className="flex justify-between items-start mb-3 mt-1">
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">{req.jenis_insiden}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 transition-colors">Pelapor: <span className="font-semibold text-slate-700 dark:text-slate-300">{req.profiles?.nama_lengkap}</span></p>
                  </div>
                  
                  <span className="text-[9px] font-bold px-2 py-1 rounded-md uppercase tracking-wider border bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50 transition-colors">
                    {req.status_laporan}
                  </span>
                </div>

                <div className="flex flex-col gap-1 text-[11px] text-slate-600 dark:text-slate-400 mb-4 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-700/50 transition-colors">
                  <div className="flex justify-between items-center">
                    <span>📅 {formatTgl(req.waktu_kejadian)}</span>
                    <span>⏰ {formatJam(req.waktu_kejadian)} WIB</span>
                  </div>
                  <div className="text-red-600 dark:text-red-400 font-medium mt-0.5 truncate transition-colors">
                    📍 {req.lokasi_kejadian}
                  </div>
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300 mb-4 flex-grow space-y-2.5 transition-colors">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 transition-colors">Kronologi: </span>
                    <span className="leading-relaxed">{req.deskripsi}</span>
                  </div>
                  {req.tindakan_sementara && (
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100 transition-colors">Tindakan: </span>
                      <span className="leading-relaxed">{req.tindakan_sementara}</span>
                    </div>
                  )}
                </div>

                <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {req.foto_insiden ? (
                      <a 
                        href={req.foto_insiden} 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex justify-center items-center gap-1.5 text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 py-2 rounded-lg border border-blue-100 dark:border-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                      >
                        📸 Lihat Foto
                      </a>
                    ) : (
                      <div className="flex justify-center items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 py-2 rounded-lg border border-slate-100 dark:border-slate-700 cursor-not-allowed transition-colors">
                        🚫 Tanpa Foto
                      </div>
                    )}
                    
                    <a 
                      href={`https://wa.me/${(req.profiles?.no_hp?.replace(/[^0-9]/g, '') || '').replace(/^0/, '62')}?text=Halo%20${req.profiles?.nama_lengkap},%20terkait%20laporan%20K3%20Anda...`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex justify-center items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 py-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      💬 Chat WA
                    </a>
                  </div>
                  
                  <K3ActionButtons id={req.id} statusSaatIni={req.status_laporan} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <span className="text-4xl block mb-3 opacity-30">🛡️</span>
            <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Laboratorium aman. Tidak ada laporan insiden K3 terbaru.</p>
          </div>
        )}
      </section>

      {/* SEKSI PERSETUJUAN LEMBUR */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-amber-500 dark:bg-amber-600 rounded-full"></span>
          Menunggu Izin Akses Lembur
        </h2>

        {ajuanLembur && ajuanLembur.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanLembur.map((req: any) => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-amber-200 dark:border-amber-900/50 shadow-sm relative overflow-hidden flex flex-col transition-colors duration-300">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500 dark:bg-amber-600 transition-colors"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{req.profiles?.nama_lengkap}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">{req.profiles?.instansi}</p>
                  </div>
                  <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider transition-colors ${
                    req.profiles?.tipe_user?.toLowerCase().includes('internal') 
                      ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' 
                      : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                  }`}>
                    {req.profiles?.tipe_user?.toLowerCase().includes('internal') ? 'Internal' : 'Eksternal'}
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 text-sm mb-4 transition-colors">
                  <p className="text-slate-700 dark:text-slate-300 mb-1 transition-colors">
                    📅 <strong>{formatTgl(req.tanggal_lembur)}</strong>
                  </p>
                  <p className="text-amber-700 dark:text-amber-400 font-bold transition-colors">
                    ⏰ {req.waktu_mulai.slice(0,5)} - {req.waktu_selesai.slice(0,5)} WIB
                  </p>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 mb-6 flex-grow transition-colors">
                  <p className="font-bold text-slate-500 dark:text-slate-400 mb-1 transition-colors">Tujuan / Alasan:</p>
                  <p className="italic bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-2 rounded-lg transition-colors">"{req.tujuan_lembur}"</p>
                </div>

                {/* LOGIKA PERAN UNTUK TOMBOL LEMBUR */}
                <div className="mt-auto">
                  {userRole === 'superadmin' ? (
                    <LemburActionButtons id={req.id} peran="admin" />
                  ) : (
                    <div className="text-center bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center justify-center gap-1">
                        🔒 Khusus Superadmin
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <span className="text-4xl block mb-3 opacity-30">🌙</span>
            <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Tidak ada pengajuan lembur yang menunggu persetujuan Anda.</p>
          </div>
        )}
      </section>

      {/* SEKSI PERSETUJUAN PERPANJANGAN RISET */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-orange-500 dark:bg-orange-600 rounded-full"></span>
          Menunggu Izin Perpanjangan Riset
        </h2>

        {ajuanPerpanjangan && ajuanPerpanjangan.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanPerpanjangan.map((req: any) => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-orange-200 dark:border-orange-900/50 shadow-sm relative overflow-hidden flex flex-col transition-colors duration-300">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-500 dark:bg-orange-600 transition-colors"></div>

                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{req.profiles?.nama_lengkap}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">{req.profiles?.instansi}</p>
                  </div>
                  <span className="text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 transition-colors">
                    Perpanjangan
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 text-xs mb-4 space-y-1 transition-colors">
                  <p className="text-slate-500 dark:text-slate-400 line-through transition-colors">Batas Lama: {formatTgl(req.tanggal_berakhir_lama)}</p>
                  <p className="text-orange-700 dark:text-orange-400 font-bold transition-colors">Batas Baru: {formatTgl(req.tanggal_berakhir_baru)}</p>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 mb-6 flex-grow space-y-3 transition-colors">
                  <div>
                    <p className="font-bold text-slate-500 dark:text-slate-400 mb-1 transition-colors">Alasan Keterlambatan:</p>
                    <p className="italic bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-2 rounded-lg transition-colors">"{req.alasan_perpanjangan}"</p>
                  </div>
                  <div>
                    <p className="font-bold text-slate-500 dark:text-slate-400 mb-1 transition-colors">Target Capaian Tambahan:</p>
                    <p className="italic bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-2 rounded-lg transition-colors">"{req.target_capaian}"</p>
                  </div>
                </div>

                <div className="mt-auto">
                  <PerpanjanganActionButtons id={req.id} peran="admin" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Tidak ada pengajuan perpanjangan riset.</p>
          </div>
        )}
      </section>

      {/* SEKSI PERSETUJUAN BEBAS LAB */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-emerald-500 dark:bg-emerald-600 rounded-full"></span>
          Menunggu Verifikasi Bebas Lab
        </h2>

        {ajuanBebasLab && ajuanBebasLab.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanBebasLab.map((req: any) => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-emerald-200 dark:border-emerald-900/50 shadow-sm relative overflow-hidden transition-colors duration-300">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500 dark:bg-emerald-600 transition-colors"></div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{req.profiles?.nama_lengkap}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 transition-colors">{req.profiles?.instansi}</p>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl mb-4 transition-colors">
                  <p className="font-bold mb-1">Pernyataan Peneliti:</p>
                  <p>• Sudah membersihkan lab</p>
                  <p>• Sudah mengembalikan alat</p>
                  <p>• Sudah menyerahkan data</p>
                </div>
                <BebasLabActionButtons id={req.id} peran="admin" />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-400 dark:text-slate-500 transition-colors duration-300">
            Belum ada pengajuan bebas lab.
          </div>
        )}
      </section>
    </div>
  );
}