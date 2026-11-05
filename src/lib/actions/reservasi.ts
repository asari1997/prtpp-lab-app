// src/lib/actions/reservasi.ts
'use server';

import { createClient } from '../supabase/server';
import { revalidatePath } from 'next/cache';
import { kirimNotifikasiAdmin, kirimNotifikasiUser } from '../push';

export async function submitReservasi(formData: FormData) {
  const supabase = await createClient();
  const now = new Date();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: 'Anda harus masuk untuk melakukan reservasi.' };
  }

  // =========================================================================
  // CEK PROFIL & SANKSI KEDISIPLINAN
  // =========================================================================
  const { data: profile } = await supabase
    .from('profiles')
    .select('nama_lengkap, tipe_user, host_id, poin_disiplin, status_akun, lulus_k3')
    .eq('id', user.id)
    .single();

  const poin = profile?.poin_disiplin ?? 100;

  if (poin < 30) {
    return { 
      success: false, 
      message: 'Sistem menolak reservasi: Akun Anda ditangguhkan sementara karena reputasi kedisiplinan di bawah 30. Silakan menghadap Koordinator Utama Lab.' 
    };
  }

  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');
  
  if (isEksternal && (profile?.status_akun !== 'Aktif' || !profile?.lulus_k3)) {
    return { 
      success: false, 
      message: 'Akses Ditolak: Anda belum lulus Induksi K3 atau akun belum diverifikasi sepenuhnya.' 
    };
  }

  // =========================================================================
  // TANGKAP DATA FORM
  // =========================================================================
  const alat_id = formData.get('alat_id') as string;
  const tujuan_riset = formData.get('tujuan_riset') as string;
  const tanggal = formData.get('tanggal') as string;
  const waktu_mulai_rencana = formData.get('waktu_mulai_rencana') as string;
  const waktu_selesai_rencana = formData.get('waktu_selesai_rencana') as string;

  // Tangkap Data Multi-hari
  const isMultiHari = formData.get('is_multihari') === 'on';
  const tanggalAkhirMultihari = formData.get('tanggal_akhir_multihari') as string;

  if (!tanggal || !waktu_mulai_rencana || !waktu_selesai_rencana) {
    return { success: false, message: 'Harap lengkapi tanggal dan jam reservasi.' };
  }

  // Tarik Aturan Alat
  const { data: alat } = await supabase
    .from('katalog_alat')
    .select('nama_alat, wajib_acc_admin, bisa_digunakan_bersama, izin_multihari, maksimal_hari_reservasi')
    .eq('id', alat_id)
    .single();

  // =========================================================================
  // LOGIKA RENTANG WAKTU (SINGLE BLOCK CONTINUOUS)
  // =========================================================================
  const dbWaktuMulai = `${tanggal}T${waktu_mulai_rencana}:00`;
  let dbWaktuSelesai = '';

  if (isMultiHari && alat?.izin_multihari && tanggalAkhirMultihari) {
    dbWaktuSelesai = `${tanggalAkhirMultihari}T${waktu_selesai_rencana}:00`;
  } else {
    dbWaktuSelesai = `${tanggal}T${waktu_selesai_rencana}:00`;
  }

  const start_obj = new Date(`${dbWaktuMulai}+07:00`);
  const end_obj = new Date(`${dbWaktuSelesai}+07:00`);

  // Validasi Dasar Waktu
  if (start_obj < now) {
    return { success: false, message: 'Tidak dapat melakukan reservasi untuk waktu yang sudah terlewati.' };
  }
  if (end_obj <= start_obj) {
    return { success: false, message: 'Waktu selesai harus lebih lambat dari waktu mulai.' };
  }

  // Validasi Batas Maksimal Multi-hari
  if (isMultiHari && alat?.izin_multihari) {
    const diffTime = Math.abs(end_obj.getTime() - start_obj.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > (alat.maksimal_hari_reservasi || 1)) {
      return { success: false, message: `Maksimal durasi reservasi alat ini adalah ${alat.maksimal_hari_reservasi} hari.` };
    }
  }

  // =========================================================================
  // VALIDASI ANTI-BENTROK (Hanya blokir jika slot sudah FIX Disetujui/Sedang Berjalan)
  // =========================================================================
  if (!alat?.bisa_digunakan_bersama) {
    const { data: bentrok, error: errBentrok } = await supabase
      .from('jadwal_reservasi')
      .select('id')
      .eq('alat_id', alat_id)
      .in('status_reservasi', ['Disetujui', 'Sedang Berjalan']) // <-- HANYA CEK YANG SUDAH FIX
      .lt('waktu_mulai_rencana', dbWaktuSelesai) 
      .gt('waktu_selesai_rencana', dbWaktuMulai) 
      .limit(1);

    if (errBentrok) {
      return { success: false, message: 'Gagal memvalidasi ketersediaan waktu ke server. Silakan coba lagi.' };
    }

    if (bentrok && bentrok.length > 0) {
      return { success: false, message: 'Jadwal bentrok! Instrumen sudah disetujui untuk periset lain pada rentang waktu tersebut.' };
    }
  }

  // =========================================================================
  // ALUR PERSETUJUAN (ROUTING)
  // =========================================================================
  const { data: setting } = await supabase.from('pengaturan_sistem').select('wajib_acc_admin').eq('id', 1).single();
  const butuhAccAdmin = setting?.wajib_acc_admin || alat?.wajib_acc_admin || poin < 60;

  let status_akhir = 'Menunggu Persetujuan'; 
  let p_host = 'Tidak Perlu';
  let p_admin = 'Menunggu';

  if (isEksternal) {
    p_host = 'Menunggu';
  } else {
    if (!butuhAccAdmin) {
      status_akhir = 'Disetujui';
      p_admin = 'Disetujui';
    }
  }

  // =========================================================================
  // INSERT SATU BARIS KE DATABASE
  // =========================================================================
  const insertPayload: any = {
    user_id: user.id,
    alat_id: alat_id,
    tujuan_riset: tujuan_riset,
    waktu_mulai_rencana: dbWaktuMulai,
    waktu_selesai_rencana: dbWaktuSelesai,
    status_reservasi: status_akhir,
    persetujuan_host: p_host,
    persetujuan_admin: p_admin,
    host_id: profile?.host_id 
  };

  // Jika langsung Auto-ACC, catat updated_at sebagai acuan grace period
  if (status_akhir === 'Disetujui') {
    insertPayload.updated_at = new Date().toISOString();
  }

  const { error } = await supabase.from('jadwal_reservasi').insert([insertPayload]);

  if (error) return { success: false, message: `Gagal menyimpan reservasi: ${error.message}` };

  // NOTIFIKASI 1: Beritahu Host jika diajukan oleh bimbingan eksternal
  if (isEksternal && profile?.host_id) {
    try {
      await kirimNotifikasiUser(
        profile.host_id,
        'Ajuan Reservasi Masuk 📩',
        `${profile.nama_lengkap || 'Periset bimbingan'} mengajukan izin penggunaan instrumen ${alat?.nama_alat || 'Laboratorium'}.`,
        '/dashboard'
      );
    } catch (notifErr) {
      console.error('Gagal mengirim notifikasi ke Host:', notifErr);
    }
  }

  // NOTIFIKASI 2: Beritahu Admin jika butuh persetujuan Admin langsung
  if (status_akhir === 'Menunggu Persetujuan' && p_admin === 'Menunggu' && p_host !== 'Menunggu') {
    try {
      await kirimNotifikasiAdmin(
        'Ajuan Reservasi Baru 📋',
        `${profile?.nama_lengkap || 'Periset'} mengajukan peminjaman ${alat?.nama_alat || 'instrumen'} dan memerlukan persetujuan Admin.`,
        '/admin/reservasi'
      );
    } catch (err) {
      console.error('Gagal kirim notif ke admin:', err);
    }
  }

  // NOTIFIKASI 3: Jika langsung Auto-ACC
  if (status_akhir === 'Disetujui') {
    try {
      await kirimNotifikasiUser(
        user.id,
        'Reservasi Alat Terkonfirmasi ✅',
        `Ajuan instrumen ${alat?.nama_alat} otomatis disetujui (Auto-ACC). Siap digunakan sesuai jadwal.`,
        '/dashboard'
      );
    } catch (notifErr) {
      console.error('Gagal mengirim notifikasi auto-acc:', notifErr);
    }
  }
  
  revalidatePath('/dashboard');
  revalidatePath('/jadwal');
  revalidatePath('/admin/reservasi');
  return { success: true };
}

export async function batalkanReservasi(reservasiId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis.' };

  const { data: currentData } = await supabase
    .from('jadwal_reservasi')
    .select('status_reservasi, waktu_mulai_rencana')
    .eq('id', reservasiId)
    .single();

  const statusTerlarang = ['Sedang Berjalan', 'Selesai', 'Batal'];
  
  if (currentData && statusTerlarang.includes(currentData.status_reservasi)) {
    return { success: false, message: 'Reservasi yang sudah berjalan atau selesai tidak dapat dibatalkan.' };
  }

  // Sanksi Pembatalan Mendadak (-5 Poin)
  if (currentData?.waktu_mulai_rencana && currentData.status_reservasi === 'Disetujui') {
    const now = new Date();
    const waktuMulai = new Date(currentData.waktu_mulai_rencana);
    
    const batasDuaJamSebelum = new Date(waktuMulai.getTime() - (2 * 60 * 60 * 1000));
    const batasTigaPuluhMenitSetelah = new Date(waktuMulai.getTime() + (30 * 60 * 1000));

    if (now >= batasDuaJamSebelum && now <= batasTigaPuluhMenitSetelah) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('poin_disiplin')
        .eq('id', user.id)
        .single();

      if (profile) {
        const poinSaatIni = profile.poin_disiplin ?? 100; 
        const poinBaru = Math.max(poinSaatIni - 5, 0); 
        
        await supabase
          .from('profiles')
          .update({ poin_disiplin: poinBaru })
          .eq('id', user.id);
      }
    }
  }

  const { error } = await supabase
    .from('jadwal_reservasi')
    .update({ status_reservasi: 'Batal' })
    .eq('id', reservasiId)
    .eq('user_id', user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin/reservasi'); 
  return { success: true };
}

export async function updateLiveTracking(reservasiId: string, aksi: 'mulai' | 'selesai') {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const now = new Date().toISOString();
  let updatePayload: any = {};

  if (aksi === 'mulai') {
    updatePayload = {
      status_reservasi: 'Sedang Berjalan',
      waktu_mulai_aktual: now
    };
  } else if (aksi === 'selesai') {
    updatePayload = {
      status_reservasi: 'Selesai',
      waktu_selesai_aktual: now
    };
  }

  const { error } = await supabase
    .from('jadwal_reservasi')
    .update(updatePayload)
    .eq('id', reservasiId)
    .eq('user_id', user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/jadwal');
  revalidatePath('/admin/reservasi');
  
  return { success: true };
}

export async function submitLogbook(formData: FormData, reservasiId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  const kondisi_awal = formData.get('kondisi_awal') as string;
  const kondisi_akhir = formData.get('kondisi_akhir') as string;
  const catatan_kendala = formData.get('catatan_kendala') as string;
  
  const rating_alat = parseInt(formData.get('rating_alat') as string) || null;
  const rating_layanan = parseInt(formData.get('rating_layanan') as string) || null;
  const ulasan_teks = formData.get('ulasan_teks') as string || null;
  
  const parameter_values: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (key.startsWith('param_')) {
      parameter_values[key.replace('param_', '')] = value as string;
    }
  });

  // 1. Simpan Data Logbook Penggunaan
  const { error: logError } = await supabase.from('logbook_penggunaan').insert([{
    reservasi_id: reservasiId,
    kondisi_awal,
    kondisi_akhir,
    catatan_kendala,
    parameter_alat: parameter_values
  }]);

  if (logError) return { success: false, message: logError.message };

  // 2. Update Status Reservasi & Ambil Flag is_tanpa_booking dari Relasi katalog_alat
  const { data: reservasi, error: resError } = await supabase
    .from('jadwal_reservasi')
    .update({ 
      status_reservasi: 'Selesai',
      waktu_selesai_aktual: new Date().toISOString(),
      rating_alat,
      rating_layanan,
      ulasan_teks
    })
    .eq('id', reservasiId)
    .select('katalog_alat(is_tanpa_booking)')
    .single();

  if (resError) return { success: false, message: resError.message };

  // 3. Cek Flag is_tanpa_booking dari Relasi katalog_alat
  // Supabase mengembalikan relasi katalog_alat sebagai objek atau array objek
  const isTanpaBooking = Array.isArray(reservasi?.katalog_alat)
    ? reservasi?.katalog_alat[0]?.is_tanpa_booking === true
    : (reservasi?.katalog_alat as any)?.is_tanpa_booking === true;

  // 4. Penambahan Poin Disiplin HANYA JIKA BUKAN Tanpa Booking (isTanpaBooking !== true)
  if (user && !isTanpaBooking) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('poin_disiplin')
      .eq('id', user.id)
      .single();
    
    if (profile) {
      const poinSekarang = profile.poin_disiplin || 0;
      const poinBaru = Math.min(100, poinSekarang + 2); // Menambah +2 poin (Maksimal 100)
      
      await supabase
        .from('profiles')
        .update({ poin_disiplin: poinBaru })
        .eq('id', user.id);
    }
  }

  revalidatePath('/dashboard');
  return { success: true };
}

export async function updatePersetujuanHost(reservasiId: string, keputusan: 'Disetujui' | 'Ditolak') {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { data: reservasi } = await supabase
    .from('jadwal_reservasi')
    .select('alat_id, user_id, waktu_mulai_rencana, waktu_selesai_rencana, katalog_alat(nama_alat)')
    .eq('id', reservasiId)
    .single();

  let statusMakro = 'Menunggu Persetujuan';
  let updatePayload: any = { persetujuan_host: keputusan };

  if (keputusan === 'Ditolak') {
    statusMakro = 'Ditolak';
    updatePayload.persetujuan_admin = 'Tidak Perlu'; 
  } else {
    const { data: alat } = await supabase
      .from('katalog_alat')
      .select('wajib_acc_admin')
      .eq('id', reservasi?.alat_id)
      .single();

    const { data: setting } = await supabase
      .from('pengaturan_sistem')
      .select('wajib_acc_admin')
      .eq('id', 1)
      .single();

    const { data: pemohon } = await supabase
      .from('profiles')
      .select('poin_disiplin')
      .eq('id', reservasi?.user_id)
      .single();

    const poinPemohon = pemohon?.poin_disiplin ?? 100;
    const butuhAccAdmin = setting?.wajib_acc_admin || alat?.wajib_acc_admin || poinPemohon < 60;

    if (!butuhAccAdmin) {
      statusMakro = 'Disetujui';
      updatePayload.persetujuan_admin = 'Disetujui'; 
    } else {
      statusMakro = 'Menunggu Persetujuan';
      updatePayload.persetujuan_admin = 'Menunggu';
    }
  }

  updatePayload.status_reservasi = statusMakro;

  // Jika status akhirnya Disetujui karena Host, catat updated_at
  if (statusMakro === 'Disetujui') {
    updatePayload.updated_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from('jadwal_reservasi')
    .update(updatePayload)
    .eq('id', reservasiId)
    .eq('host_id', user.id);

  if (error) return { success: false, message: error.message };

  if (statusMakro === 'Disetujui' && reservasi) {
    const { data: ajuanTertimpa } = await supabase
      .from('jadwal_reservasi')
      .select('id, user_id')
      .eq('alat_id', reservasi.alat_id)
      .eq('status_reservasi', 'Menunggu Persetujuan')
      .neq('id', reservasiId) 
      .lt('waktu_mulai_rencana', reservasi.waktu_selesai_rencana)
      .gt('waktu_selesai_rencana', reservasi.waktu_mulai_rencana);

    if (ajuanTertimpa && ajuanTertimpa.length > 0) {
      const idsTertimpa = ajuanTertimpa.map(a => a.id);

      await supabase
        .from('jadwal_reservasi')
        .update({
          status_reservasi: 'Ditolak',
          persetujuan_admin: 'Ditolak',
          catatan_admin: 'Gugur otomatis: Slot waktu telah disetujui untuk periset lain.'
        })
        .in('id', idsTertimpa);

      const namaAlat = reservasi.katalog_alat?.nama_alat || 'alat';
      for (const a of ajuanTertimpa) {
        try {
          await kirimNotifikasiUser(
            a.user_id,
            'Pengajuan Reservasi Gugur ⚠️',
            `Ajuan instrumen ${namaAlat} Anda pada slot tersebut gugur karena slot waktu telah disetujui untuk pemohon lain.`,
            '/dashboard'
          );
        } catch (notifErr) {
          console.error('Gagal kirim notif gugur:', notifErr);
        }
      }
    }
  }

  if (reservasi?.user_id) {
    try {
      const namaAlat = reservasi.katalog_alat?.nama_alat || 'Alat';
      if (keputusan === 'Disetujui') {
        const pesan = statusMakro === 'Disetujui'
          ? `Ajuan instrumen ${namaAlat} telah disetujui host dan siap digunakan sesuai jadwal.`
          : `Ajuan instrumen ${namaAlat} telah disetujui Host. Menunggu verifikasi akhir Admin Lab.`;

        await kirimNotifikasiUser(
          reservasi.user_id,
          'Persetujuan Host Diterima ✅',
          pesan,
          '/dashboard'
        );
      } else {
        await kirimNotifikasiUser(
          reservasi.user_id,
          'Ajuan Reservasi Ditolak Host ❌',
          `Host pembimbing belum menyetujui ajuan instrumen ${namaAlat}.`,
          '/dashboard'
        );
      }
    } catch (notifErr) {
      console.error('Gagal kirim notifikasi respon host:', notifErr);
    }
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin/reservasi');
  revalidatePath('/jadwal');
  return { success: true };
}

export async function updatePersetujuanAdmin(
  reservasiId: string,
  keputusan: 'Disetujui' | 'Ditolak',
  alasanTolak?: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    return { success: false, message: 'Hanya Admin/Superadmin yang dapat memproses.' };
  }

  const { data: reservasi, error: errFetch } = await supabase
    .from('jadwal_reservasi')
    .select('user_id, alat_id, waktu_mulai_rencana, waktu_selesai_rencana, katalog_alat(nama_alat)')
    .eq('id', reservasiId)
    .single();

  if (errFetch || !reservasi) {
    return { success: false, message: 'Data reservasi tidak ditemukan.' };
  }

  const status_reservasi = keputusan === 'Disetujui' ? 'Disetujui' : 'Ditolak';

  const updatePayload: any = {
    persetujuan_admin: keputusan,
    status_reservasi
  };

  // Jika disetujui admin, catat waktu updated_at untuk acuan grace period
  if (keputusan === 'Disetujui') {
    updatePayload.updated_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from('jadwal_reservasi')
    .update(updatePayload)
    .eq('id', reservasiId);

  if (error) return { success: false, message: error.message };

  if (keputusan === 'Disetujui') {
    const { data: ajuanTertimpa } = await supabase
      .from('jadwal_reservasi')
      .select('id, user_id')
      .eq('alat_id', reservasi.alat_id)
      .eq('status_reservasi', 'Menunggu Persetujuan')
      .neq('id', reservasiId) 
      .lt('waktu_mulai_rencana', reservasi.waktu_selesai_rencana)
      .gt('waktu_selesai_rencana', reservasi.waktu_mulai_rencana);

    if (ajuanTertimpa && ajuanTertimpa.length > 0) {
      const idsTertimpa = ajuanTertimpa.map(a => a.id);

      await supabase
        .from('jadwal_reservasi')
        .update({
          status_reservasi: 'Ditolak',
          persetujuan_admin: 'Ditolak',
          catatan_admin: 'Gugur otomatis: Slot waktu telah disetujui untuk periset lain.'
        })
        .in('id', idsTertimpa);

      const namaAlat = reservasi.katalog_alat?.nama_alat || 'alat';
      for (const a of ajuanTertimpa) {
        try {
          await kirimNotifikasiUser(
            a.user_id,
            'Pengajuan Reservasi Gugur ⚠️',
            `Ajuan instrumen ${namaAlat} Anda pada slot tersebut gugur karena slot waktu telah disetujui untuk pemohon lain.`,
            '/dashboard'
          );
        } catch (notifErr) {
          console.error('Gagal kirim notif gugur:', notifErr);
        }
      }
    }
  }

  try {
    const namaAlat = reservasi.katalog_alat?.nama_alat || 'Alat Laboratorium';
    if (keputusan === 'Disetujui') {
      await kirimNotifikasiUser(
        reservasi.user_id,
        'Reservasi Alat Disetujui Admin ✅',
        `Ajuan instrumen ${namaAlat} telah disetujui. Tombol mulai aktif sesuai jadwal.`,
        '/dashboard'
      );
    } else {
      await kirimNotifikasiUser(
        reservasi.user_id,
        'Reservasi Alat Ditolak Admin ❌',
        `Ajuan instrumen ${namaAlat} belum disetujui: ${alasanTolak || 'Tidak memenuhi ketentuan'}.`,
        '/dashboard'
      );
    }
  } catch (notifErr) {
    console.error('Push notification gagal dikirim:', notifErr);
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin/reservasi');
  revalidatePath('/jadwal');
  return { success: true };
}

export async function buatReservasiInstan(alatId: string, durasiJam: number = 1) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Harus login terlebih dahulu.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('host_id, tipe_user')
    .eq('id', user.id)
    .single();

  const sekarang = new Date();
  // Ketersediaan durasi dihitung sesuai input pengguna (durasiJam * 60 menit * 60 detik * 1000 ms)
  const waktuSelesai = new Date(sekarang.getTime() + durasiJam * 60 * 60 * 1000);

  const formatWIB = (d: Date) => {
    const wibDate = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const yyyy = wibDate.getFullYear();
    const mm = String(wibDate.getMonth() + 1).padStart(2, '0');
    const dd = String(wibDate.getDate()).padStart(2, '0');
    const hh = String(wibDate.getHours()).padStart(2, '0');
    const min = String(wibDate.getMinutes()).padStart(2, '0');
    const ss = String(wibDate.getSeconds()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`;
  };

  const { error } = await supabase.from('jadwal_reservasi').insert([{
    user_id: user.id,
    alat_id: alatId,
    host_id: profile?.host_id || null,
    waktu_mulai_rencana: formatWIB(sekarang),
    waktu_selesai_rencana: formatWIB(waktuSelesai),
    status_reservasi: 'Disetujui',
    persetujuan_host: 'Disetujui',
    persetujuan_admin: 'Disetujui',
    tujuan_riset: `Penggunaan Instan Tanpa Booking (${durasiJam} Jam)`,
    updated_at: new Date().toISOString()
  }]);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  return { success: true };
}