// src/app/(protected)/dashboard/RiwayatAdministrasi.tsx
import { createClient } from '../../../lib/supabase/server';
import { Clock, CalendarPlus, FileCheck, AlertCircle } from 'lucide-react';

export default async function RiwayatAdministrasi({ userId, tipeUser }: { userId: string, tipeUser: string }) {
  const supabase = await createClient();

  // 1. Ambil Data Lembur (Untuk Semua Tipe User)
  const { data: lemburData } = await supabase
    .from('pengajuan_lembur')
    .select('id, created_at, status_pengajuan, tanggal_lembur, tujuan_lembur')
    .eq('user_id', userId);

  let perpanjanganData: any[] | null = [];
  let bebasLabData: any[] | null = [];

  // 2. Ambil Data Tambahan Khusus Eksternal
  const isEksternal = tipeUser?.toLowerCase().includes('eksternal') || tipeUser?.toLowerCase().includes('mahasiswa');
  
  if (isEksternal) {
    const [resPerpanjangan, resBebasLab] = await Promise.all([
      // Ambil tanggal_berakhir_lama dan tanggal_berakhir_baru alih-alih durasi_tambahan
      supabase.from('pengajuan_perpanjangan')
        .select('id, created_at, status_pengajuan, tanggal_berakhir_lama, tanggal_berakhir_baru, alasan_perpanjangan')
        .eq('user_id', userId),
      supabase.from('pengajuan_bebas_lab')
        .select('id, created_at, status_pengajuan, catatan_admin')
        .eq('user_id', userId)
    ]);
    perpanjanganData = resPerpanjangan.data;
    bebasLabData = resBebasLab.data;
  }

  // 3. Normalisasi dan Gabungkan Semua Data
  const riwayat = [
    ...(lemburData || []).map(item => ({
      id: item.id,
      jenis: 'Lembur / Kerja Libur',
      tanggal_dibuat: item.created_at,
      status: item.status_pengajuan,
      detail: `Rencana tgl: ${item.tanggal_lembur} - ${item.tujuan_lembur}`,
      icon: Clock,
      color: 'text-orange-600',
      bg: 'bg-orange-100'
    })),

    ...(perpanjanganData || []).map(item => {
      // Kalkulasi Durasi Tambahan secara realtime
      let durasiHari = 0;
      if (item.tanggal_berakhir_lama && item.tanggal_berakhir_baru) {
        const tglLama = new Date(item.tanggal_berakhir_lama).getTime();
        const tglBaru = new Date(item.tanggal_berakhir_baru).getTime();
        durasiHari = Math.round((tglBaru - tglLama) / (1000 * 60 * 60 * 24));
      }

      return {
        id: item.id,
        jenis: 'Perpanjangan Riset',
        tanggal_dibuat: item.created_at,
        status: item.status_pengajuan,
        detail: `Tambahan ${durasiHari > 0 ? durasiHari : 0} hari - ${item.alasan_perpanjangan || '-'}`,
        icon: CalendarPlus,
        color: 'text-purple-600',
        bg: 'bg-purple-100'
      };
    }),

    ...(bebasLabData || []).map(item => ({
      id: item.id,
      jenis: 'Surat Bebas Lab',
      tanggal_dibuat: item.created_at,
      status: item.status_pengajuan,
      detail: item.catatan_admin ? `Catatan Admin: ${item.catatan_admin}` : 'Pengecekan kebersihan dan pengembalian alat',
      icon: FileCheck,
      color: 'text-emerald-600',
      bg: 'bg-emerald-100'
    }))
  ];

  // 4. Urutkan dari yang terbaru
  riwayat.sort((a, b) => new Date(b.tanggal_dibuat).getTime() - new Date(a.tanggal_dibuat).getTime());

  if (riwayat.length === 0) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center">
        <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-3" />
        <h3 className="text-sm font-bold text-slate-700">Belum Ada Riwayat Administrasi</h3>
        <p className="text-xs text-slate-500 mt-1">Pengajuan lembur atau bebas lab Anda akan muncul di sini.</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
      <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
        <span className="w-1.5 h-6 bg-blue-600 rounded-full"></span> Status Layanan Administrasi
      </h2>
      
      <div className="space-y-4">
        {riwayat.map((item) => {
          const Icon = item.icon;
          return (
            <div key={`${item.jenis}-${item.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 gap-4 hover:border-blue-100 transition-colors">
              
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl flex-shrink-0 ${item.bg} ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">{item.jenis}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.detail}</p>
                  <p className="text-[10px] text-slate-400 mt-2 font-medium">
                    Diajukan: {new Date(item.tanggal_dibuat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>

              <div className="sm:text-right flex-shrink-0">
                <span className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  item.status === 'Disetujui' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                  item.status === 'Ditolak' ? 'bg-red-50 text-red-700 border-red-200' :
                  'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {item.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}