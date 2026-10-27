// src/app/jadwal/page.tsx
import { createClient } from '../../../lib/supabase/server';
import JadwalViewClient from './JadwalViewClient';

export const revalidate = 0; 

export default async function JadwalPublikPage() {
  const supabase = await createClient();

  // 1. Cek User dan Otorisasi Tampilan Tombol WA
  const { data: { user } } = await supabase.auth.getUser();
  let allowShowWA = false;

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('tipe_user, status_akun, lulus_k3')
      .eq('id', user.id)
      .single();

    const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');
    
    if (isEksternal && (profile?.status_akun !== 'Aktif' || !profile?.lulus_k3)) {
      allowShowWA = false;
    } else {
      allowShowWA = true;
    }
  }

  // 2. Ambil data jadwal yang masih aktif hari ini atau ke depan
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const { data: jadwal } = await supabase
    .from('jadwal_reservasi')
    .select(`
      id,
      waktu_mulai_rencana,
      waktu_selesai_rencana,
      status_reservasi,
      profiles!user_id ( nama_lengkap, instansi, no_hp ), 
      katalog_alat ( nama_alat, lokasi, bisa_digunakan_bersama )
    `)
    .in('status_reservasi', ['Disetujui', 'Sedang Berjalan'])
    .gte('waktu_selesai_rencana', startOfToday.toISOString())
    .order('waktu_mulai_rencana', { ascending: true });

  // 3. Fungsi pengelompokan: Pecah reservasi multi-hari agar muncul di SETIAP tanggal rentangnya
  const groupedJadwal: Record<string, any[]> = {};

  (jadwal || []).forEach((curr: any) => {
    const tglMulai = new Date(curr.waktu_mulai_rencana);
    const tglSelesai = new Date(curr.waktu_selesai_rencana);

    const loopDate = new Date(Math.max(tglMulai.getTime(), startOfToday.getTime()));
    loopDate.setHours(0, 0, 0, 0);

    const endDate = new Date(tglSelesai);
    endDate.setHours(0, 0, 0, 0);

    const isMultiHari = tglMulai.toDateString() !== tglSelesai.toDateString();

    while (loopDate <= endDate) {
      const dateKey = loopDate.toLocaleDateString('id-ID', { 
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
      });

      if (!groupedJadwal[dateKey]) {
        groupedJadwal[dateKey] = [];
      }

      groupedJadwal[dateKey].push({
        ...curr,
        isMultiHari,
        tanggalTampil: loopDate.toISOString()
      });

      loopDate.setDate(loopDate.getDate() + 1);
    }
  });

  // 4. Lemparkan data ke Client Component
  return <JadwalViewClient groupedJadwal={groupedJadwal} showWA={allowShowWA} />;
}