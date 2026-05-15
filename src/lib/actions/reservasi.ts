// src/lib/actions/reservasi.ts
'use server';

import { createClient } from '../supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export async function submitReservasi(formData: FormData) {
  const supabase = await createClient();
  const now = new Date();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: 'Anda harus masuk untuk melakukan reservasi.' };
  }

  const alat_id = formData.get('alat_id') as string;
  const tujuan_riset = formData.get('tujuan_riset') as string;
  
  const tanggal = formData.get('tanggal') as string;
  const waktu_mulai_rencana = formData.get('waktu_mulai_rencana') as string;
  const waktu_selesai_rencana = formData.get('waktu_selesai_rencana') as string;

  if (!tanggal || !waktu_mulai_rencana || !waktu_selesai_rencana) {
    return { success: false, message: 'Harap lengkapi tanggal dan jam reservasi.' };
  }

  // =========================================================================
  // PERUBAHAN UTAMA: GUNAKAN STRING MURNI (WALL TIME)
  // Format YYYY-MM-DDTHH:mm:00 (Tanpa tambahan +07:00 atau huruf Z)
  // =========================================================================
  const dbWaktuMulai = `${tanggal}T${waktu_mulai_rencana}:00`;
  const dbWaktuSelesai = `${tanggal}T${waktu_selesai_rencana}:00`;

  // PERBAIKAN: Tempelkan +07:00 KHUSUS untuk validasi matematika di server Netlify
  const start_obj = new Date(`${dbWaktuMulai}+07:00`);
  const end_obj = new Date(`${dbWaktuSelesai}+07:00`);

  // VALIDASI 1: Cek apakah waktu mulai sudah lewat
  if (start_obj < now) {
    return { 
      success: false, 
      message: 'Tidak dapat melakukan reservasi untuk waktu yang sudah terlewati.' 
    };
  }

  // VALIDASI 2: Waktu selesai harus setelah waktu mulai
  if (start_obj >= end_obj) {
     return { success: false, message: 'Waktu selesai harus lebih lambat dari waktu mulai.' };
  }

  // =========================================================================
  // LOGIKA CEK BENTROK JADWAL 
  // Menggunakan dbWaktuMulai dan dbWaktuSelesai (String Murni)
  // =========================================================================
  const { data: bentrok, error: errBentrok } = await supabase
    .from('jadwal_reservasi')
    .select('id')
    .eq('alat_id', alat_id)
    .in('status_reservasi', ['Menunggu Persetujuan', 'Disetujui', 'Sedang Berjalan']) 
    .lt('waktu_mulai_rencana', dbWaktuSelesai) // Menggunakan string, bukan ISOString
    .gt('waktu_selesai_rencana', dbWaktuMulai) // Menggunakan string, bukan ISOString
    .limit(1);

  if (errBentrok) {
    console.error("Error Cek Bentrok:", errBentrok.message);
    return { success: false, message: 'Gagal memvalidasi ketersediaan waktu ke server. Silakan coba lagi.' };
  }

  if (bentrok && bentrok.length > 0) {
    return { success: false, message: 'Jadwal bentrok! Instrumen sudah direservasi pada rentang waktu tersebut.' };
  }

  // =========================================================================
  // LOGIKA STATUS CERDAS (SMART ROUTING)
  // =========================================================================
  const { data: profile } = await supabase.from('profiles').select('tipe_user, host_id').eq('id', user.id).single();
  const { data: setting } = await supabase.from('pengaturan_sistem').select('wajib_acc_admin').eq('id', 1).single();

  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');

  let status_akhir = 'Menunggu Persetujuan'; 
  let p_host = 'Tidak Perlu';
  let p_admin = 'Menunggu';

  if (isEksternal) {
    p_host = 'Menunggu';
  } else {
    if (setting?.wajib_acc_admin === false) {
      status_akhir = 'Disetujui';
      p_admin = 'Disetujui';
    }
  }

  // =========================================================================
  // INSERT KE DATABASE
  // Masukkan string mentah (dbWaktuMulai) agar Supabase menyimpannya sesuai input
  // =========================================================================
  const { error } = await supabase.from('jadwal_reservasi').insert([{
    user_id: user.id,
    alat_id: alat_id, // Gunakan variabel alat_id yang sudah diambil di atas
    tujuan_riset: tujuan_riset,
    waktu_mulai_rencana: dbWaktuMulai,   // <-- String murni
    waktu_selesai_rencana: dbWaktuSelesai, // <-- String murni
    status_reservasi: status_akhir,
    persetujuan_host: p_host,
    persetujuan_admin: p_admin,
    host_id: profile?.host_id 
  }]);

  if (error) return { success: false, message: `Gagal: ${error.message}` };
  
  return { success: true };
}

export async function batalkanReservasi(reservasiId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis.' };

  // 1. Ambil status saat ini untuk memastikan belum 'Sedang Berjalan' atau 'Selesai'
  const { data: currentData } = await supabase
    .from('jadwal_reservasi')
    .select('status_reservasi')
    .eq('id', reservasiId)
    .single();

  const statusTerlarang = ['Sedang Berjalan', 'Selesai', 'Batal'];
  
  if (currentData && statusTerlarang.includes(currentData.status_reservasi)) {
    return { success: false, message: 'Reservasi yang sudah berjalan atau selesai tidak dapat dibatalkan.' };
  }

  // 2. Jika aman, baru update menjadi 'Batal'
  const { error } = await supabase
    .from('jadwal_reservasi')
    .update({ status_reservasi: 'Batal' })
    .eq('id', reservasiId)
    .eq('user_id', user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin/reservasi'); // Agar admin juga melihat perubahan ini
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
    // Pastikan hanya pemilik reservasi yang bisa menekan tombol ini
    .eq('id', reservasiId)
    .eq('user_id', user.id);

  if (error) return { success: false, message: error.message };

  // Refresh semua halaman yang terdampak
  revalidatePath('/dashboard');
  revalidatePath('/jadwal');
  revalidatePath('/admin/reservasi');
  
  return { success: true };
}

export async function submitLogbook(formData: FormData, reservasiId: string) {
  const supabase = await createClient();
  
  // Ambil semua data dari form
  const kondisi_awal = formData.get('kondisi_awal') as string;
  const kondisi_akhir = formData.get('kondisi_akhir') as string;
  const catatan_kendala = formData.get('catatan_kendala') as string;
  
  // Kumpulkan parameter dinamis ke dalam objek JSON
  const parameter_values: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (key.startsWith('param_')) {
      parameter_values[key.replace('param_', '')] = value as string;
    }
  });

  // 1. Simpan ke tabel logbook_penggunaan
  const { error: logError } = await supabase.from('logbook_penggunaan').insert([{
    reservasi_id: reservasiId,
    kondisi_awal,
    kondisi_akhir,
    catatan_kendala,
    parameter_alat: parameter_values
  }]);

  if (logError) return { success: false, message: logError.message };

  // 2. Update status reservasi menjadi Selesai & catat waktu_selesai_aktual
  const { error: resError } = await supabase
    .from('jadwal_reservasi')
    .update({ 
      status_reservasi: 'Selesai',
      waktu_selesai_aktual: new Date().toISOString()
    })
    .eq('id', reservasiId);

  if (resError) return { success: false, message: resError.message };

  revalidatePath('/dashboard');
  return { success: true };
}

// src/lib/actions/reservasi.ts

export async function updatePersetujuanHost(reservasiId: string, keputusan: 'Disetujui' | 'Ditolak') {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  // Siapkan variabel penampung status
  let statusMakro = 'Menunggu Persetujuan';
  let updatePayload: any = { persetujuan_host: keputusan };

  if (keputusan === 'Ditolak') {
    statusMakro = 'Ditolak';
    updatePayload.persetujuan_admin = 'Tidak Perlu'; // Tutup jalur ke admin
  } else {
    // JIKA HOST SETUJU: Cek pengaturan Superadmin!
    const { data: setting } = await supabase
      .from('pengaturan_sistem')
      .select('wajib_acc_admin')
      .eq('id', 1)
      .single();

    if (setting?.wajib_acc_admin === false) {
      // Jika toggle Admin mati, langsung tembus!
      statusMakro = 'Disetujui';
      updatePayload.persetujuan_admin = 'Disetujui'; // Otomatis disetujui sistem
    } else {
      // Jika toggle Admin aktif, teruskan ke meja Admin
      statusMakro = 'Menunggu Persetujuan';
      updatePayload.persetujuan_admin = 'Menunggu';
    }
  }

  // Masukkan status makro yang sudah benar ke dalam payload
  updatePayload.status_reservasi = statusMakro;

  // Eksekusi update ke database
  const { error } = await supabase
    .from('jadwal_reservasi')
    .update(updatePayload)
    .eq('id', reservasiId)
    .eq('host_id', user.id);

  if (error) return { success: false, message: error.message };

  // Pastikan import { revalidatePath } from 'next/cache'; ada di paling atas file
  revalidatePath('/dashboard');
  revalidatePath('/admin/reservasi');
  revalidatePath('/jadwal');
  return { success: true };
}