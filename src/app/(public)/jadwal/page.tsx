// src/app/jadwal/page.tsx
import { createClient } from '../../../lib/supabase/server';
import JadwalViewClient from './JadwalViewClient'; // Import Client Component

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
    
    // Cegah kemunculan WA jika ia user eksternal yang belum aktif atau belum lulus K3
    if (isEksternal && (profile?.status_akun !== 'Aktif' || !profile?.lulus_k3)) {
      allowShowWA = false;
    } else {
      allowShowWA = true; // Internal atau Eksternal yang sudah verified
    }
  }

  // 2. Ambil data jadwal yang sudah disetujui/berjalan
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
      katalog_alat ( nama_alat, lokasi )
    `)
    .in('status_reservasi', ['Disetujui', 'Sedang Berjalan'])
    .gte('waktu_mulai_rencana', startOfToday.toISOString())
    .order('waktu_mulai_rencana', { ascending: true });

  // 3. Fungsi pengelompokan berdasarkan Tanggal
  const groupedJadwal = (jadwal || []).reduce((acc: any, curr: any) => {
    const dateObj = new Date(curr.waktu_mulai_rencana);
    const dateKey = dateObj.toLocaleDateString('id-ID', { 
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
    });
    
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(curr);
    return acc;
  }, {});

  // 4. Lemparkan (pass) data ke Client Component
  return <JadwalViewClient groupedJadwal={groupedJadwal} showWA={allowShowWA} />;
}