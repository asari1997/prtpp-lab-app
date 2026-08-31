// src/lib/actions/auth.ts
'use server';

import { createClient } from '../supabase/server';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache'; 
import { kirimNotifikasiUser, kirimNotifikasiAdmin } from '../push';

export async function loginAction(formData: FormData) {
  const supabase = await createClient();
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  // 1. CEK KETERSEDIAAN EMAIL DI DATABASE
  const { data: existingUser } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (!existingUser) {
    return { 
      success: false, 
      message: 'Email tidak terdaftar di database. Silakan lakukan Registrasi terlebih dahulu.' 
    };
  }

  // 2. LANJUTKAN PROSES LOGIN
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { success: false, message: 'Kata sandi yang Anda masukkan salah.' };
  }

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
  
  // Ekstrak data & Flag Verifikasi
  const nimNik = formData.get('nim_nik') as string;
  const programStudi = formData.get('program_studi') as string;
  const butuhVerifikasi = formData.get('butuh_verifikasi') === 'true';

  // 2. Daftarkan akun ke sistem Auth Supabase
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError || !authData.user) {
    return { success: false, message: authError?.message || 'Gagal mendaftar.' };
  }

  // 3. Tentukan Status Akun secara Dinamis
  let statusAkun = 'Menunggu Verifikasi Host'; // Default untuk Eksternal
  
  if (tipe_user === 'Internal') {
    if (butuhVerifikasi) {
      statusAkun = 'Menunggu Verifikasi Admin'; // Tahan jika mengusulkan Kelris baru
    } else {
      statusAkun = 'Aktif'; // Langsung aktif jika pilih Kelris yang sudah ada
    }
  }

  // 4. Susun data profil berdasarkan Tipe User
  const profileData: any = {
    id: authData.user.id,
    nama_lengkap,
    no_hp,
    tipe_user,
    status_akun: statusAkun,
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
    profileData.nim_nik = nimNik;
    profileData.program_studi = programStudi;
    profileData.tanggal_mulai_riset = formData.get('tanggal_mulai_riset') as string;
  profileData.tanggal_selesai_riset = formData.get('tanggal_selesai_riset') as string;
  }

  // 5. Masukkan data ke tabel profiles
  const { error: profileError } = await supabase.from('profiles').insert([profileData]);

  if (profileError) {
    return { success: false, message: 'Gagal menyimpan profil: ' + profileError.message };
  }

  // 6. SINKRONISASI MASTER DATA (HANYA INSTANSI)
  try {
    if (tipe_user === 'Eksternal' && profileData.instansi) {
      const instansiBaru = profileData.instansi.trim();
      const { data: existingInstansi } = await supabase
        .from('master_data')
        .select('id')
        .eq('kategori', 'INSTANSI')
        .ilike('nilai', instansiBaru)
        .maybeSingle();

      if (!existingInstansi && instansiBaru !== '') {
        await supabase.from('master_data').insert([{ kategori: 'INSTANSI', nilai: instansiBaru }]);
      }
    }
  } catch (syncError) {
    console.error("Gagal sinkronisasi master data:", syncError);
  }

  // =========================================================================
  // PICU NOTIFIKASI REGISTRASI
  // =========================================================================
  try {
    if (tipe_user === 'Eksternal') {
      // 1. Notifikasi ke Host Pembimbing
      if (profileData.host_id) {
        await kirimNotifikasiUser(
          profileData.host_id,
          'Verifikasi Akun Mahasiswa/Tamu 👤',
          `${nama_lengkap} (${profileData.instansi}) mendaftar dan memilih Anda sebagai Host Pembimbing.`,
          '/dashboard'
        );
      }
      
      // 2. Notifikasi tembusan ke Admin
      await kirimNotifikasiAdmin(
        'Pendaftar Eksternal Baru 👤',
        `${nama_lengkap} (${profileData.instansi}) mendaftar (Masa riset: ${profileData.tanggal_mulai_riset} s.d ${profileData.tanggal_selesai_riset}).`,
        '/admin/users'
      );
    } else {
      // Notifikasi pendaftar Internal ke Admin
      await kirimNotifikasiAdmin(
        'Periset Internal Terdaftar 🔬',
        `${nama_lengkap} (${profileData.asal_kelris || 'Internal BRIN'}) telah bergabung ke portal laboratorium.`,
        '/admin/users'
      );
    }
  } catch (notifErr) {
    console.error('Gagal mengirim notifikasi registrasi:', notifErr);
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
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { success: false, message: 'Tidak ada akses.' };

    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles')
      .select('nama_lengkap, instansi, host_id')
      .eq('id', targetUserId)
      .single();

    if (targetError || targetProfile?.host_id !== user.id) {
      return { 
        success: false, 
        message: 'Akses ditolak: Anda bukan pembimbing/host yang ditunjuk untuk periset ini.' 
      };
    }

    const statusBaru = keputusan === 'Setuju' ? 'Menunggu Verifikasi Admin' : 'Ditolak';

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      console.error("CRITICAL ERROR: SUPABASE_SERVICE_ROLE_KEY tidak ditemukan!");
      return { 
        success: false, 
        message: 'Terjadi kesalahan konfigurasi server (Kunci Admin hilang). Hubungi Superadmin.' 
      };
    }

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

    // =========================================================================
    // PICU NOTIFIKASI RESPON HOST KE ADMIN & USER
    // =========================================================================
    try {
      if (keputusan === 'Setuju') {
        // Notifikasi ke Admin bahwa akun bimbingan siap diverifikasi
        await kirimNotifikasiAdmin(
          'Verifikasi Pengguna Eksternal 👤',
          `Akun ${targetProfile.nama_lengkap} (${targetProfile.instansi}) telah disetujui host dan menunggu verifikasi Admin.`,
          '/admin/users'
        );

        // Notifikasi ke User bimbingan
        await kirimNotifikasiUser(
          targetUserId,
          'Host Menyetujui Akun Anda ✅',
          'Host telah memverifikasi bimbingan. Akun Anda sedang menunggu persetujuan akhir Admin Lab.',
          '/dashboard'
        );
      } else {
        // Notifikasi penolakan ke User bimbingan
        await kirimNotifikasiUser(
          targetUserId,
          'Verifikasi Akun Ditolak Host ❌',
          'Host tidak mengonfirmasi status bimbingan. Silakan hubungi pembimbing Anda.',
          '/dashboard'
        );
      }
    } catch (notifErr) {
      console.error('Gagal mengirim notifikasi status bimbingan:', notifErr);
    }

    revalidatePath('/dashboard');
    return { success: true };

  } catch (error: any) {
    console.error("Unhandled error di updateStatusAkunBimbingan:", error);
    return { success: false, message: 'Terjadi kesalahan sistem yang tidak terduga.' };
  }
}

export async function submitInduksiK3(userId: string, skor: number) {
  const supabase = await createClient();
  const SKOR_MINIMAL = 80;

  if (skor >= SKOR_MINIMAL) {
    const { error } = await supabase
      .from('profiles')
      .update({ lulus_k3: true })
      .eq('id', userId);

    if (error) return { success: false, message: error.message };
    
    // Notifikasi kelulusan induksi K3 ke user
    try {
      await kirimNotifikasiUser(
        userId,
        'Lulus Induksi K3 Laboratorium 🎓',
        'Selamat! Anda telah lulus uji pemahaman K3. Akses reservasi instrumen kini terbuka.',
        '/dashboard'
      );
    } catch (notifErr) {
      console.error('Gagal kirim notif K3:', notifErr);
    }

    revalidatePath('/dashboard');
    revalidatePath('/layanan/induksi');
    
    return { success: true, message: 'Selamat! Anda lulus induksi K3.' };
  }

  return { success: false, message: 'Skor Anda belum memenuhi syarat kelulusan.' };
}