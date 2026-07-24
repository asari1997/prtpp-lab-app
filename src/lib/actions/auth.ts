// src/lib/actions/auth.ts
'use server';

import { createClient } from '../supabase/server';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'; // Import client khusus admin untuk bypass RLS
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache'; 

export async function loginAction(formData: FormData) {
  const supabase = await createClient();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  // ==========================================
  // 1. CEK KETERSEDIAAN EMAIL DI DATABASE
  // ==========================================
  const { data: existingUser } = await supabase
    .from('profiles')
    .select('id') // Kita cukup cek ID-nya saja untuk efisiensi
    .eq('email', email)
    .maybeSingle();

  // Jika tidak ditemukan data dengan email tersebut:
  if (!existingUser) {
    return { 
      success: false, 
      message: 'Email tidak terdaftar di database. Silakan lakukan Registrasi terlebih dahulu.' 
    };
  }

  // ==========================================
  // 2. JIKA EMAIL ADA, LANJUTKAN PROSES LOGIN
  // ==========================================
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Karena kita sudah tahu email-nya benar (lolos tahap 1), 
    // maka jika ada error di sini, pasti karena kata sandinya yang salah.
    return { success: false, message: 'Kata sandi yang Anda masukkan salah.' };
  }

  // Jika berhasil, arahkan ke halaman dasbor
  redirect('/dashboard');
}

export async function registerAction(formData: FormData) {
  const supabase = await createClient();
  
  // 1. Ekstrak data umum
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const nama_lengkap = formData.get('nama_lengkap') as string;
  const no_hp = formData.get('no_hp') as string;
  const tipe_user = formData.get('tipe_user') as 'Internal' | 'Eksternal';
  
  // Ekstrak data baru
  const nimNik = formData.get('nim_nik') as string;
  const programStudi = formData.get('program_studi') as string;

  // 2. Daftarkan akun ke sistem Auth Supabase
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError || !authData.user) {
    return { success: false, message: authError?.message || 'Gagal mendaftar.' };
  }

  // 3. Susun data profil berdasarkan Tipe User
  const profileData: any = {
    id: authData.user.id,
    nama_lengkap,
    no_hp,
    tipe_user,
    status_akun: tipe_user === 'Internal' ? 'Aktif' : 'Menunggu Verifikasi Host',
  };

  if (tipe_user === 'Internal') {
    profileData.nip = formData.get('nip') as string;
    profileData.asal_kelris = formData.get('asal_kelris') as string;
    profileData.instansi = 'BRIN';
    profileData.lulus_k3 = true;
  } else {
    profileData.instansi = formData.get('instansi') as string;
    profileData.jenjang_eksternal = formData.get('jenjang') as string;
    profileData.host_id = formData.get('host_id') as string;
    profileData.lulus_k3 = false;

    // MASUKKAN DATA BARU KE PAYLOAD DATABASE
    profileData.nim_nik = nimNik;
    profileData.program_studi = programStudi;
  }

  // 4. Masukkan data ke tabel profiles
  const { error: profileError } = await supabase.from('profiles').insert([profileData]);

  if (profileError) {
    return { success: false, message: 'Gagal menyimpan profil: ' + profileError.message };
  }

  // =========================================================================
  // 5. LOGIKA SINKRONISASI MASTER DATA (AUTO-POPULATE)
  // =========================================================================
  try {
    if (tipe_user === 'Internal' && profileData.asal_kelris) {
      const kelrisBaru = profileData.asal_kelris.trim();
      
      // Cek apakah Kelris sudah ada (case-insensitive)
      const { data: existingKelris } = await supabase
        .from('master_data')
        .select('id')
        .eq('kategori', 'KELOMPOK_RISET')
        .ilike('nilai', kelrisBaru)
        .maybeSingle();

      // Jika belum ada, masukkan diam-diam ke master_data
      if (!existingKelris && kelrisBaru !== '') {
        await supabase.from('master_data').insert([{ kategori: 'KELOMPOK_RISET', nilai: kelrisBaru }]);
      }
    } 
    else if (tipe_user === 'Eksternal' && profileData.instansi) {
      const instansiBaru = profileData.instansi.trim();
      
      // Cek apakah Instansi sudah ada (case-insensitive)
      const { data: existingInstansi } = await supabase
        .from('master_data')
        .select('id')
        .eq('kategori', 'INSTANSI')
        .ilike('nilai', instansiBaru)
        .maybeSingle();

      // Jika belum ada, masukkan diam-diam ke master_data
      if (!existingInstansi && instansiBaru !== '') {
        await supabase.from('master_data').insert([{ kategori: 'INSTANSI', nilai: instansiBaru }]);
      }
    }
  } catch (syncError) {
    console.error("Gagal sinkronisasi master data:", syncError);
  }

  return { success: true, message: 'Pendaftaran berhasil! Silakan masuk.' };
}

export async function getResearchers() {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nama_lengkap')
    .eq('tipe_user', 'Internal')
    .eq('status_akun', 'Aktif')
    .order('nama_lengkap', { ascending: true });

  if (error) {
    console.error('Gagal mengambil daftar periset:', error.message);
    return [];
  }
  
  return data;
}

export async function updateStatusAkunBimbingan(targetUserId: string, keputusan: 'Setuju' | 'Tolak') {
  try {
    // 1. Inisialisasi client user reguler untuk memeriksa siapa yang sedang login
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { success: false, message: 'Tidak ada akses.' };

    // 2. Validasi Keamanan
    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles')
      .select('host_id')
      .eq('id', targetUserId)
      .single();

    if (targetError || targetProfile?.host_id !== user.id) {
      return { 
        success: false, 
        message: 'Akses ditolak: Anda bukan pembimbing/host yang ditunjuk untuk periset ini.' 
      };
    }

    // 3. Tentukan status rute selanjutnya
    const statusBaru = keputusan === 'Setuju' ? 'Menunggu Verifikasi Admin' : 'Ditolak';

    // 4. Pengecekan Keberadaan Kunci Rahasia
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      console.error("CRITICAL ERROR: SUPABASE_SERVICE_ROLE_KEY tidak ditemukan di environment variables!");
      return { 
        success: false, 
        message: 'Terjadi kesalahan konfigurasi server (Kunci Admin hilang). Hubungi Superadmin.' 
      };
    }

    // 5. EKSEKUSI BYPASS RLS MENGGUNAKAN SERVICE ROLE KEY
    const supabaseAdmin = createSupabaseAdmin(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    );

    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ status_akun: statusBaru })
      .eq('id', targetUserId);

    if (updateError) {
      return { success: false, message: updateError.message };
    }

    return { success: true };

  } catch (error: any) {
    console.error("Unhandled error di updateStatusAkunBimbingan:", error);
    return { success: false, message: 'Terjadi kesalahan sistem yang tidak terduga.' };
  }
}

export async function submitInduksiK3(userId: string, skor: number) {
  const supabase = await createClient();
  
  // 2. SESUAIKAN SKOR MINIMAL DENGAN FRONTEND (80)
  const SKOR_MINIMAL = 80;

  if (skor >= SKOR_MINIMAL) {
    const { error } = await supabase
      .from('profiles')
      .update({ lulus_k3: true })
      .eq('id', userId);

    if (error) return { success: false, message: error.message };
    
    // 3. PENTING: BACA ULANG CACHE DASHBOARD
    revalidatePath('/dashboard');
    revalidatePath('/layanan/induksi');
    
    return { success: true, message: 'Selamat! Anda lulus induksi K3.' };
  }

  return { success: false, message: 'Skor Anda belum memenuhi syarat kelulusan.' };
}