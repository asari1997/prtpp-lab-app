// src/lib/actions/reservasi.ts
'use server';

import { createClient } from '../supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { kirimNotifikasiUser } from '../push';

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
    .select('tipe_user, host_id, poin_disiplin, status_akun, lulus_k3')
    .eq('id', user.id)
    .single();

  const poin = profile?.poin_disiplin ?? 100;

  if (poin < 30) {
    return { 
      success: false, 
      message: 'Sistem menolak reservasi: Akun Anda ditangguhkan sementara karena reputasi kedisiplinan di bawah 30. Silakan menghadap Admin Lab.' 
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
    .select('wajib_acc_admin, bisa_digunakan_bersama, izin_multihari, maksimal_hari_reservasi')
    .eq('id', alat_id)
    .single();

  // =========================================================================
  // LOGIKA RENTANG WAKTU (SINGLE BLOCK CONTINUOUS)
  // =========================================================================
  const dbWaktuMulai = `${tanggal}T${waktu_mulai_rencana}:00`;
  let dbWaktuSelesai = '';

  if (isMultiHari && alat?.izin_multihari && tanggalAkhirMultihari) {
    // Jika Multi-hari, gabungkan Tanggal Akhir dengan Waktu Selesai
    dbWaktuSelesai = `${tanggalAkhirMultihari}T${waktu_selesai_rencana}:00`;
  } else {
    // Mode Single Day (Klasik)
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

  // Validasi Batas Maksimal Multi-hari (di backend)
  if (isMultiHari && alat?.izin_multihari) {
    const diffTime = Math.abs(end_obj.getTime() - start_obj.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > (alat.maksimal_hari_reservasi || 1)) {
      return { success: false, message: `Maksimal durasi reservasi alat ini adalah ${alat.maksimal_hari_reservasi} hari.` };
    }
  }

  // =========================================================================
  // VALIDASI ANTI-BENTROK 
  // =========================================================================
  // Cek Bentrok (Hanya jika alat tidak bisa digunakan bersama)
  if (!alat?.bisa_digunakan_bersama) {
    const { data: bentrok, error: errBentrok } = await supabase
      .from('jadwal_reservasi')
      .select('id')
      .eq('alat_id', alat_id)
      .in('status_reservasi', ['Menunggu Persetujuan', 'Disetujui', 'Sedang Berjalan']) 
      .lt('waktu_mulai_rencana', dbWaktuSelesai) 
      .gt('waktu_selesai_rencana', dbWaktuMulai) 
      .limit(1);

    if (errBentrok) {
      return { success: false, message: 'Gagal memvalidasi ketersediaan waktu ke server. Silakan coba lagi.' };
    }

    if (bentrok && bentrok.length > 0) {
      return { success: false, message: 'Jadwal bentrok! Instrumen sudah direservasi pada rentang waktu tersebut oleh periset lain.' };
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
  const { error } = await supabase.from('jadwal_reservasi').insert([{
    user_id: user.id,
    alat_id: alat_id,
    tujuan_riset: tujuan_riset,
    waktu_mulai_rencana: dbWaktuMulai,
    waktu_selesai_rencana: dbWaktuSelesai,
    status_reservasi: status_akhir,
    persetujuan_host: p_host,
    persetujuan_admin: p_admin,
    host_id: profile?.host_id 
  }]);

  if (error) return { success: false, message: `Gagal menyimpan reservasi: ${error.message}` };
  
  return { success: true };
}

export async function batalkanReservasi(reservasiId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis.' };

  // 1. Ambil data status dan jadwal rencana dari reservasi terkait
  const { data: currentData } = await supabase
    .from('jadwal_reservasi')
    .select('status_reservasi, waktu_mulai_rencana')
    .eq('id', reservasiId)
    .single();

  const statusTerlarang = ['Sedang Berjalan', 'Selesai', 'Batal'];
  
  if (currentData && statusTerlarang.includes(currentData.status_reservasi)) {
    return { success: false, message: 'Reservasi yang sudah berjalan atau selesai tidak dapat dibatalkan.' };
  }

  // =========================================================================
  // IMPLEMENTASI SANKSI 3: PENALTI -5 POIN (PEMBATALAN MENDADAK)
  // Syarat 1: Status ajuan SUDAH DISETUJUI
  // Syarat 2: Rentang: < 2 jam sebelum mulai hingga 30 menit setelah mulai
  // =========================================================================
  if (currentData?.waktu_mulai_rencana && currentData.status_reservasi === 'Disetujui') {
    const now = new Date();
    const waktuMulai = new Date(currentData.waktu_mulai_rencana);
    
    // Hitung batas waktu (dalam format milidetik)
    const batasDuaJamSebelum = new Date(waktuMulai.getTime() - (2 * 60 * 60 * 1000));
    const batasTigaPuluhMenitSetelah = new Date(waktuMulai.getTime() + (30 * 60 * 1000));

    // Jika waktu klik BATAL berada di dalam rentang "Mendadak" tersebut
    if (now >= batasDuaJamSebelum && now <= batasTigaPuluhMenitSetelah) {
      
      // Ambil poin saat ini
      const { data: profile } = await supabase
        .from('profiles')
        .select('poin_disiplin')
        .eq('id', user.id)
        .single();

      if (profile) {
        // Ganti 10000 jika Anda sudah mengimplementasikan skala poin puluhan ribu
        const poinSaatIni = profile.poin_disiplin ?? 100; 
        // Kurangi 5, gunakan Math.max agar poin tidak minus
        const poinBaru = Math.max(poinSaatIni - 5, 0); 
        
        // Eksekusi potong poin
        await supabase
          .from('profiles')
          .update({ poin_disiplin: poinBaru })
          .eq('id', user.id);
      }
    }
  }

  // =========================================================================
  // 2. Eksekusi Pembatalan Reservasi
  // =========================================================================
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
  
  // Tangkap nilai ulasan
  const rating_alat = parseInt(formData.get('rating_alat') as string) || null;
  const rating_layanan = parseInt(formData.get('rating_layanan') as string) || null;
  const ulasan_teks = formData.get('ulasan_teks') as string || null;
  
  const parameter_values: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (key.startsWith('param_')) {
      parameter_values[key.replace('param_', '')] = value as string;
    }
  });

  const { error: logError } = await supabase.from('logbook_penggunaan').insert([{
    reservasi_id: reservasiId,
    kondisi_awal,
    kondisi_akhir,
    catatan_kendala,
    parameter_alat: parameter_values
  }]);

  if (logError) return { success: false, message: logError.message };

  // Update status, waktu selesai aktual, DAN masukan ulasan (rating & teks)
  const { error: resError } = await supabase
    .from('jadwal_reservasi')
    .update({ 
      status_reservasi: 'Selesai',
      waktu_selesai_aktual: new Date().toISOString(),
      rating_alat,
      rating_layanan,
      ulasan_teks
    })
    .eq('id', reservasiId);

  if (resError) return { success: false, message: resError.message };

  // TAMBAHAN APRESIASI: +2 poin jika isi logbook (Tanpa batas maksimal)
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('poin_disiplin').eq('id', user.id).single();
    
    if (profile) {
      // Ambil poin saat ini (default 0 jika kosong), lalu tambahkan 2
      const poinSekarang = profile.poin_disiplin || 0;
      const poinBaru = poinSekarang + 2;
      
      await supabase.from('profiles').update({ poin_disiplin: poinBaru }).eq('id', user.id);
    }
  }

  revalidatePath('/dashboard');
  return { success: true };
}

export async function updatePersetujuanHost(reservasiId: string, keputusan: 'Disetujui' | 'Ditolak') {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  let statusMakro = 'Menunggu Persetujuan';
  let updatePayload: any = { persetujuan_host: keputusan };

  if (keputusan === 'Ditolak') {
    statusMakro = 'Ditolak';
    updatePayload.persetujuan_admin = 'Tidak Perlu'; 
  } else {
    // =========================================================================
    // EVALUASI RUTING SETELAH HOST MENYETUJUI (CEK POIN USER)
    // =========================================================================
    
    // 1. Ambil ID alat & user_id dari reservasi terkait
    const { data: reservasi } = await supabase
      .from('jadwal_reservasi')
      .select('alat_id, user_id')
      .eq('id', reservasiId)
      .single();

    // 2. Ambil parameter spesifik alat
    const { data: alat } = await supabase
      .from('katalog_alat')
      .select('wajib_acc_admin')
      .eq('id', reservasi?.alat_id)
      .single();

    // 3. Ambil parameter global sistem
    const { data: setting } = await supabase
      .from('pengaturan_sistem')
      .select('wajib_acc_admin')
      .eq('id', 1)
      .single();

    // 4. Ambil reputasi disiplin si pemohon
    const { data: pemohon } = await supabase
      .from('profiles')
      .select('poin_disiplin')
      .eq('id', reservasi?.user_id)
      .single();

    const poinPemohon = pemohon?.poin_disiplin ?? 100;

    // 5. Kalkulasi rute
    // User eksternal yang baru di-ACC Host HANYA masuk ke Admin jika salah satu kondisi ini terpenuhi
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

  const { error } = await supabase
    .from('jadwal_reservasi')
    .update(updatePayload)
    .eq('id', reservasiId)
    .eq('host_id', user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin/reservasi');
  revalidatePath('/jadwal');
  return { success: true };
}


export async function buatReservasiInstan(alatId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Harus login terlebih dahulu.' };

  // 1. Ambil data profil pemohon untuk mengecek host_id (jika user eksternal)
  const { data: profile } = await supabase
    .from('profiles')
    .select('host_id, tipe_user')
    .eq('id', user.id)
    .single();

  const sekarang = new Date();
  const satuJamKedepan = new Date(sekarang.getTime() + 60 * 60 * 1000);

  // Format string WIB (Asia/Jakarta)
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

  // 2. Insert dengan status BYPASS PENUH (Host & Admin langsung lolos)
  const { error } = await supabase.from('jadwal_reservasi').insert([{
    user_id: user.id,
    alat_id: alatId,
    host_id: profile?.host_id || null, // Tetap kaitkan ke host jika ada, untuk catatan riwayat
    waktu_mulai_rencana: formatWIB(sekarang),
    waktu_selesai_rencana: formatWIB(satuJamKedepan),
    status_reservasi: 'Disetujui',       // Langsung Disetujui
    persetujuan_host: 'Disetujui',       // Bypass ACC Host
    persetujuan_admin: 'Disetujui'      // Bypass ACC Admin
  }]);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  return { success: true };
}

// Saat Admin / Host menyetujui ajuan
await kirimNotifikasiUser(
  reservasi.user_id,
  'Reservasi Alat Disetujui ✅',
  `Ajuan instrumen ${namaAlat} telah disetujui. Tombol mulai aktif sesuai jadwal.`,
  '/dashboard'
);

// Saat ajuan ditolak
await kirimNotifikasiUser(
  reservasi.user_id,
  'Reservasi Alat Ditolak ❌',
  `Ajuan instrumen ${namaAlat} belum disetujui: ${alasanTolak}`,
  '/dashboard'
);

if (hostId) {
  await kirimNotifikasiUser(
    hostId,
    'Ajuan Reservasi Masuk 📩',
    `${namaMahasiswa} mengajukan izin penggunaan instrumen ${namaAlat}.`,
    '/dashboard'
  );
}