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

  // ========================================================
  // 5. PERBAIKAN: Ambil Laporan Insiden K3 (Gunakan pelapor_id)
  // ========================================================
  const { data: laporanK3, error: errorK3 } = await supabase
    .from('laporan_k3')
    // Memanggil relasi profil berdasarkan pelapor_id
    .select('*, profiles!pelapor_id(nama_lengkap, no_hp)')
    .order('waktu_kejadian', { ascending: false })
    .limit(10);

  // Tambahkan log error untuk membantu proses debugging di terminal
  if (errorK3) {
    console.error("🚨 ERROR QUERY LAPORAN K3:", errorK3.message);
  }
  // ========================================================

  // Helper format tanggal
  const formatTgl = (isoDate: string) => {
    return new Date(isoDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const formatJam = (isoDate: string) => {
    return new Date(isoDate).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-20">
      <Link href="/admin" className="text-sm font-bold text-rose-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Pusat Kendali
      </Link>

      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Manajemen Layanan & K3</h1>
        <p className="text-slate-500 mt-2">Pusat persetujuan administrasi lembur dan pelaporan keselamatan.</p>
      </div>

      {/* SEKSI LAPORAN INSIDEN K3 (PRIORITAS UTAMA) */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-red-600 rounded-full animate-pulse"></span>
          Pemantauan Insiden K3
        </h2>

        {laporanK3 && laporanK3.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {laporanK3.map((req: any) => (
              <div key={req.id} className="bg-white p-6 rounded-3xl border border-red-200 shadow-sm relative overflow-hidden flex flex-col">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-red-600"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-red-800">{req.jenis_insiden}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Pelapor: <strong>{req.profiles?.nama_lengkap}</strong></p>
                  </div>
                  
                  {/* PERBAIKAN: Memanfaatkan kolom status_laporan */}
                  <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider ${
                    req.status_laporan === 'Selesai' ? 'bg-emerald-50 text-emerald-600' :
                    req.status_laporan === 'Menunggu Tindakan' ? 'bg-amber-50 text-amber-600' :
                    'bg-red-50 text-red-600'
                  }`}>
                    {req.status_laporan || 'Baru'}
                  </span>
                </div>

                <div className="bg-red-50 p-3 rounded-xl border border-red-100 text-sm mb-4 space-y-1">
                  <p className="text-slate-700">📅 {formatTgl(req.waktu_kejadian)}</p>
                  <p className="text-slate-700">⏰ {formatJam(req.waktu_kejadian)} WIB</p>
                  <p className="text-red-700 font-medium">📍 {req.lokasi_kejadian}</p>
                </div>

                <div className="text-xs text-slate-600 mb-4 flex-grow space-y-3">
                  <div>
                    <p className="font-bold text-slate-500 mb-1">Kronologi:</p>
                    <p className="bg-white border border-slate-100 p-2 rounded-lg leading-relaxed">{req.deskripsi}</p>
                  </div>
                  {req.tindakan_sementara && (
                    <div>
                      <p className="font-bold text-slate-500 mb-1">Tindakan Sementara:</p>
                      <p className="bg-white border border-slate-100 p-2 rounded-lg leading-relaxed">{req.tindakan_sementara}</p>
                    </div>
                  )}
                </div>

                {/* Info Kontak Pelapor */}
                <div className="mt-auto pt-4 border-t border-slate-100 flex flex-col gap-2">
                  <a 
                    href={`https://wa.me/${req.profiles?.no_hp?.replace(/[^0-9]/g, '')}?text=Halo%20${req.profiles?.nama_lengkap},%20terkait%20laporan%20K3%20Anda...`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition text-center text-xs flex justify-center items-center gap-2"
                  >
                    Hubungi Pelapor via WA
                  </a>
                  
                  {/* TAMBAHKAN TOMBOL AKSI K3 DI SINI */}
                  <K3ActionButtons id={req.id} statusSaatIni={req.status_laporan} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-200 text-center">
            <span className="text-4xl block mb-3 opacity-30">🛡️</span>
            <p className="text-slate-500 font-medium">Laboratorium aman. Tidak ada laporan insiden K3 terbaru.</p>
          </div>
        )}
      </section>

      {/* SEKSI PERSETUJUAN LEMBUR */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-amber-500 rounded-full"></span>
          Menunggu Izin Akses Lembur
        </h2>

        {ajuanLembur && ajuanLembur.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanLembur.map((req: any) => (
              <div key={req.id} className="bg-white p-6 rounded-3xl border border-amber-200 shadow-sm relative overflow-hidden flex flex-col">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800">{req.profiles?.nama_lengkap}</h3>
                    <p className="text-xs text-slate-500">{req.profiles?.instansi}</p>
                  </div>
                  <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider ${
                    req.profiles?.tipe_user?.toLowerCase().includes('internal') 
                      ? 'bg-emerald-50 text-emerald-600' 
                      : 'bg-blue-50 text-blue-600'
                  }`}>
                    {req.profiles?.tipe_user?.toLowerCase().includes('internal') ? 'Internal' : 'Eksternal'}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-sm mb-4">
                  <p className="text-slate-700 mb-1">
                    📅 <strong>{formatTgl(req.tanggal_lembur)}</strong>
                  </p>
                  <p className="text-amber-700 font-bold">
                    ⏰ {req.waktu_mulai.slice(0,5)} - {req.waktu_selesai.slice(0,5)} WIB
                  </p>
                </div>

                <div className="text-xs text-slate-600 mb-6 flex-grow">
                  <p className="font-bold text-slate-500 mb-1">Tujuan / Alasan:</p>
                  <p className="italic bg-white border border-slate-100 p-2 rounded-lg">"{req.tujuan_lembur}"</p>
                </div>

                <div className="mt-auto">
                  <LemburActionButtons id={req.id} peran="admin" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-200 text-center">
            <span className="text-4xl block mb-3 opacity-30">🌙</span>
            <p className="text-slate-500 font-medium">Tidak ada pengajuan lembur yang menunggu persetujuan Anda.</p>
          </div>
        )}
      </section>

      {/* SEKSI PERSETUJUAN PERPANJANGAN RISET */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-orange-500 rounded-full"></span>
          Menunggu Izin Perpanjangan Riset
        </h2>

        {ajuanPerpanjangan && ajuanPerpanjangan.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanPerpanjangan.map((req: any) => (
              <div key={req.id} className="bg-white p-6 rounded-3xl border border-orange-200 shadow-sm relative overflow-hidden flex flex-col">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-orange-500"></div>

                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800">{req.profiles?.nama_lengkap}</h3>
                    <p className="text-xs text-slate-500">{req.profiles?.instansi}</p>
                  </div>
                  <span className="text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider bg-orange-50 text-orange-600">
                    Perpanjangan
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs mb-4 space-y-1">
                  <p className="text-slate-500 line-through">Batas Lama: {formatTgl(req.tanggal_berakhir_lama)}</p>
                  <p className="text-orange-700 font-bold">Batas Baru: {formatTgl(req.tanggal_berakhir_baru)}</p>
                </div>

                <div className="text-xs text-slate-600 mb-6 flex-grow space-y-3">
                  <div>
                    <p className="font-bold text-slate-500 mb-1">Alasan Keterlambatan:</p>
                    <p className="italic bg-white border border-slate-100 p-2 rounded-lg">"{req.alasan_perpanjangan}"</p>
                  </div>
                  <div>
                    <p className="font-bold text-slate-500 mb-1">Target Capaian Tambahan:</p>
                    <p className="italic bg-white border border-slate-100 p-2 rounded-lg">"{req.target_capaian}"</p>
                  </div>
                </div>

                <div className="mt-auto">
                  <PerpanjanganActionButtons id={req.id} peran="admin" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-200 text-center">
            <p className="text-slate-500 font-medium">Tidak ada pengajuan perpanjangan riset.</p>
          </div>
        )}
      </section>

      {/* SEKSI PERSETUJUAN BEBAS LAB */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-emerald-500 rounded-full"></span>
          Menunggu Verifikasi Bebas Lab
        </h2>

        {ajuanBebasLab && ajuanBebasLab.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanBebasLab.map((req: any) => (
              <div key={req.id} className="bg-white p-6 rounded-3xl border border-emerald-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-500"></div>
                <h3 className="font-bold text-slate-800">{req.profiles?.nama_lengkap}</h3>
                <p className="text-xs text-slate-500 mb-4">{req.profiles?.instansi}</p>
                <div className="text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl mb-4">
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
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-200 text-center text-slate-400">
            Belum ada pengajuan bebas lab.
          </div>
        )}
      </section>
    </div>
  );
}