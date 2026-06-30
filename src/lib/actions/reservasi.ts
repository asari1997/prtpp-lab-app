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

  const dbWaktuMulai = `${tanggal}T${waktu_mulai_rencana}:00`;
  const dbWaktuSelesai = `${tanggal}T${waktu_selesai_rencana}:00`;

  const start_obj = new Date(`${dbWaktuMulai}+07:00`);
  const end_obj = new Date(`${dbWaktuSelesai}+07:00`);

  // VALIDASI 1: Cek waktu
  if (start_obj < now) {
    return { success: false, message: 'Tidak dapat melakukan reservasi untuk waktu yang sudah terlewati.' };
  }
  if (start_obj >= end_obj) {
     return { success: false, message: 'Waktu selesai harus lebih lambat dari waktu mulai.' };
  }

  // =========================================================================
  // PERUBAHAN 1: AMBIL ATRIBUT KHUSUS ALAT
  // =========================================================================
  const { data: alat } = await supabase
    .from('katalog_alat')
    .select('wajib_acc_admin, bisa_digunakan_bersama')
    .eq('id', alat_id)
    .single();

  // =========================================================================
  // PERUBAHAN 2: LOGIKA CEK BENTROK JADWAL BERSYARAT
  // Hanya lakukan pengecekan jika alat TIDAK bisa digunakan bersama
  // =========================================================================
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
      console.error("Error Cek Bentrok:", errBentrok.message);
      return { success: false, message: 'Gagal memvalidasi ketersediaan waktu ke server. Silakan coba lagi.' };
    }

    if (bentrok && bentrok.length > 0) {
      return { success: false, message: 'Jadwal bentrok! Instrumen sudah direservasi pada rentang waktu tersebut.' };
    }
  }

  // =========================================================================
  // PERUBAHAN 3: LOGIKA STATUS CERDAS BERDASARKAN ALAT & SISTEM
  // =========================================================================
  const { data: profile } = await supabase.from('profiles').select('tipe_user, host_id').eq('id', user.id).single();
  const { data: setting } = await supabase.from('pengaturan_sistem').select('wajib_acc_admin').eq('id', 1).single();

  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');
  
  // Alat butuh ACC jika Pengaturan Global menyala ATAU Pengaturan Spesifik Alat menyala
  const butuhAccAdmin = setting?.wajib_acc_admin || alat?.wajib_acc_admin;

  let status_akhir = 'Menunggu Persetujuan'; 
  let p_host = 'Tidak Perlu';
  let p_admin = 'Menunggu';

  if (isEksternal) {
    p_host = 'Menunggu';
  } else {
    // Jika tidak butuh ACC Admin (baik global maupun spesifik alat bernilai false)
    if (!butuhAccAdmin) {
      status_akhir = 'Disetujui';
      p_admin = 'Disetujui';
    }
  }

  // =========================================================================
  // INSERT KE DATABASE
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

  if (error) return { success: false, message: `Gagal: ${error.message}` };
  
  return { success: true };
}

export async function batalkanReservasi(reservasiId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis.' };

  const { data: currentData } = await supabase
    .from('jadwal_reservasi')
    .select('status_reservasi')
    .eq('id', reservasiId)
    .single();

  const statusTerlarang = ['Sedang Berjalan', 'Selesai', 'Batal'];
  
  if (currentData && statusTerlarang.includes(currentData.status_reservasi)) {
    return { success: false, message: 'Reservasi yang sudah berjalan atau selesai tidak dapat dibatalkan.' };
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
  
  const kondisi_awal = formData.get('kondisi_awal') as string;
  const kondisi_akhir = formData.get('kondisi_akhir') as string;
  const catatan_kendala = formData.get('catatan_kendala') as string;
  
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
    // PERUBAHAN 4: EVALUASI KEPUTUSAN ADMIN SETELAH HOST MENYETUJUI
    // =========================================================================
    
    // 1. Ambil ID alat dari reservasi terkait
    const { data: reservasi } = await supabase
      .from('jadwal_reservasi')
      .select('alat_id')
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

    // 4. Kalkulasi rute
    const butuhAccAdmin = setting?.wajib_acc_admin || alat?.wajib_acc_admin;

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