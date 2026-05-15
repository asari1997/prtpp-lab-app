// src/app/(protected)/admin/reservasi/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import ActionButtons from './ActionButtons';

export default async function AdminReservasiPage() {
  const supabase = await createClient();

  // 1. Proteksi Halaman
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // 2. Ambil semua data reservasi
  const { data: allReservasi, error } = await supabase
    .from('jadwal_reservasi')
    .select(`
      id,
      waktu_mulai_rencana,
      waktu_selesai_rencana,
      status_reservasi,
      persetujuan_host,
      tujuan_riset,
      profiles!user_id ( nama_lengkap, instansi, tipe_user ), 
      katalog_alat ( nama_alat )
    `)
    .order('created_at', { ascending: false });

  // PENDETEKSI ERROR: Ini akan memunculkan tulisan merah di Terminal/CMD VS Code Anda!
  if (error) {
    console.error("🚨 ERROR SUPABASE RESERVASI:", error.message);
  }

  const reservasi = allReservasi ?? [];

  // ====================================================================
  // LOGIKA PENGURUTAN KUSTOM (CUSTOM SORTING) YANG AMAN
  // ====================================================================
  // Gunakan [...reservasi] (Spread Operator) untuk menduplikasi array 
  // agar tidak memodifikasi data asli dari Supabase yang bersifat Read-Only.
  const reservasiTersortir = [...reservasi].sort((a, b) => {
    const bobotA = a.status_reservasi === 'Menunggu Persetujuan' ? 0 : 1;
    const bobotB = b.status_reservasi === 'Menunggu Persetujuan' ? 0 : 1;

    if (bobotA !== bobotB) {
      return bobotA - bobotB;
    }

    // Pastikan menangani nilai null jika waktu_mulai belum diisi
    const waktuA = a.waktu_mulai_rencana ? new Date(a.waktu_mulai_rencana).getTime() : 0;
    const waktuB = b.waktu_mulai_rencana ? new Date(b.waktu_mulai_rencana).getTime() : 0;
    return waktuB - waktuA; 
  });

  // Fungsi Format Tanggal Lengkap
  const formatTglLengkap = (tglMulai: string, tglSelesai: string) => {
    const mulai = new Date(tglMulai);
    const selesai = new Date(tglSelesai);

    const tanggal = mulai.toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric'
    });

    const jamMulai = mulai.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const jamSelesai = selesai.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    return { tanggal, rentangWaktu: `${jamMulai} - ${jamSelesai}` };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      
      <Link href="/admin" className="text-sm font-bold text-blue-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Manajemen Reservasi</h1>
          <p className="text-slate-500">Tinjau dan setujui pengajuan alat dari peneliti secara real-time.</p>
        </div>
      </div>

      {reservasiTersortir.length > 0 ? (
        <div className="overflow-x-auto bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-wider">Peneliti</th>
                <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-wider">Instrumen</th>
                <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-wider">Jadwal Rencana</th>
                <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="p-5 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reservasiTersortir.map((item: any) => (
                <tr 
                  key={item.id} 
                  className={`transition ${item.status_reservasi === 'Menunggu Persetujuan' ? 'bg-amber-50/30 hover:bg-amber-50/60' : 'hover:bg-slate-50/50'}`}
                >
                  <td className="p-5">
                    <p className="font-bold text-slate-800">{item.profiles?.nama_lengkap}</p>
                    <p className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded inline-block mt-1">
                      {item.profiles?.instansi}
                    </p>
                  </td>
                  <td className="p-5 font-medium text-slate-700">
                    {item.katalog_alat?.nama_alat}
                  </td>
                  <td className="p-5">
                    {(() => {
                      const { tanggal, rentangWaktu } = formatTglLengkap(item.waktu_mulai_rencana, item.waktu_selesai_rencana);
                      return (
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-700">{tanggal}</span>
                          <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md inline-block w-fit mt-1">
                            {rentangWaktu}
                          </span>
                        </div>
                      );
                    })()}
                  </td>

                  {/* KOLOM STATUS: Sekarang menampilkan info jika tertahan di Host */}
                  <td className="p-5">
                    {item.persetujuan_host === 'Menunggu' ? (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border bg-amber-50 text-amber-700 border-amber-200">
                        <span className="animate-pulse">⏳</span> Menunggu ACC Host
                      </span>
                    ) : (
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold border inline-block ${
                        item.status_reservasi === 'Menunggu Persetujuan' ? 'bg-amber-100 text-amber-700 border-amber-200' : 
                        item.status_reservasi === 'Disetujui' ? 'bg-blue-50 text-blue-600 border-blue-200' : 
                        item.status_reservasi === 'Sedang Berjalan' ? 'bg-indigo-50 text-indigo-600 border-indigo-200' :
                        item.status_reservasi === 'Selesai' ? 'bg-green-50 text-green-600 border-green-200' : 
                        item.status_reservasi === 'Ditolak' ? 'bg-red-50 text-red-600 border-red-200' : 
                        'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {item.status_reservasi}
                      </span>
                    )}
                  </td>

                  {/* KOLOM AKSI: Dikunci jika Host belum setuju */}
                  <td className="p-5 text-center">
                    {item.persetujuan_host === 'Menunggu' ? (
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase italic">Tertahan di Host</span>
                        <span className="text-[9px] text-slate-400">Menunggu Validasi Peneliti Internal</span>
                      </div>
                    ) : item.status_reservasi === 'Menunggu Persetujuan' ? (
                      <ActionButtons reservasiId={item.id} />
                    ) : (
                      <div className="text-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Selesai Diproses</span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
          <p className="text-slate-500 font-medium">Belum ada antrean reservasi masuk.</p>
        </div>
      )}
    </div>
  );
}