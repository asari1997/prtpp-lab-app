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
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-100 dark:bg-orange-900/30'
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
        color: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-100 dark:bg-purple-900/30'
      };
    }),

    ...(bebasLabData || []).map(item => ({
      id: item.id,
      jenis: 'Surat Bebas Lab',
      tanggal_dibuat: item.created_at,
      status: item.status_pengajuan,
      detail: item.catatan_admin ? `Catatan Admin: ${item.catatan_admin}` : 'Pengecekan kebersihan dan pengembalian alat',
      icon: FileCheck,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-900/30'
    }))
  ];

  // 4. Urutkan dari yang terbaru
  riwayat.sort((a, b) => new Date(b.tanggal_dibuat).getTime() - new Date(a.tanggal_dibuat).getTime());

  return (
    <>
      <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-3 transition-colors">
        <span className="w-2 h-7 bg-blue-600 dark:bg-blue-500 rounded-full"></span> Status Layanan Administrasi
      </h2>

      {riwayat.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-center transition-colors duration-300">
          <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3 transition-colors" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 transition-colors">Belum Ada Riwayat Administrasi</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 transition-colors">Pengajuan lembur atau bebas lab Anda akan muncul di sini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {riwayat.map((item) => {
            const Icon = item.icon;
            return (
              <div key={`${item.jenis}-${item.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 gap-4 shadow-sm hover:shadow-md transition-all duration-300">
                
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl flex-shrink-0 transition-colors ${item.bg} ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 transition-colors">{item.jenis}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 transition-colors">{item.detail}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-medium transition-colors">
                      Diajukan: {new Date(item.tanggal_dibuat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right flex-shrink-0">
                  <span className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    item.status === 'Disetujui' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' :
                    item.status === 'Ditolak' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50' :
                    'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                  }`}>
                    {item.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}