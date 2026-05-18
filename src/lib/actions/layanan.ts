// src/lib/actions/layanan.ts
'use server';

import { createClient } from '../supabase/server';
import { revalidatePath } from 'next/cache';
import nodemailer from 'nodemailer'; 

export async function submitLaporK3(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis, silakan login.' };

  const { data: profile } = await supabase.from('profiles').select('nama_lengkap').eq('id', user.id).single();

  const fileFoto = formData.get('foto_insiden') as File | null;
  let fotoUrl = null;

  if (fileFoto && fileFoto.size > 0) {
    try {
      const fileExt = fileFoto.name.split('.').pop();
      const fileName = `k3-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const arrayBuffer = await fileFoto.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('katalog-gambar') 
        .upload(fileName, arrayBuffer, { contentType: fileFoto.type, upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage.from('katalog-gambar').getPublicUrl(fileName);
        fotoUrl = data.publicUrl;
      }
    } catch (e) {
      console.error("Error Proses Foto K3:", e);
    }
  }

  const waktuLokal = formData.get('waktu_kejadian') as string;
  const waktuKejadianIso = new Date(waktuLokal).toISOString();
  const jenisInsiden = formData.get('jenis_insiden') as string;
  const lokasiKejadian = formData.get('lokasi_kejadian') as string;

  const { error } = await supabase.from('laporan_k3').insert([{
    pelapor_id: user.id,
    jenis_insiden: jenisInsiden,
    lokasi_kejadian: lokasiKejadian,
    waktu_kejadian: waktuKejadianIso,
    deskripsi: formData.get('deskripsi'),
    tindakan_sementara: formData.get('tindakan_sementara'),
    foto_insiden: fotoUrl
  }]);

  if (error) return { success: false, message: `Gagal mengirim laporan: ${error.message}` };

  // ====================================================================
  // BLOK PENGIRIMAN NOTIFIKASI WHATSAPP & EMAIL
  // ====================================================================
  try {
    const pesanWA = `🚨 *DARURAT K3 PRTPP LAB* 🚨\n\n*Jenis Insiden:* ${jenisInsiden}\n*Lokasi:* ${lokasiKejadian}\n*Pelapor:* ${profile?.nama_lengkap}\n*Waktu:* ${waktuLokal}\n\nSegera cek Dasbor Admin untuk detail dan foto kejadian.`;

    // 1. Eksekusi WhatsApp (Fonnte)
    if (process.env.FONNTE_TOKEN && process.env.WA_TARGET) {
      await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          'Authorization': process.env.FONNTE_TOKEN
        },
        body: new URLSearchParams({
          target: process.env.WA_TARGET,
          message: pesanWA
        })
      });
    }

    // 2. Eksekusi Email (Nodemailer)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      // Konten Email Berbasis HTML
      const htmlEmail = `
        <h2 style="color: #d9534f;">🚨 Laporan Insiden K3 Laboratorium</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Jenis Insiden</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${jenisInsiden}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Lokasi</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${lokasiKejadian}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Pelapor</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${profile?.nama_lengkap}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Waktu</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${waktuLokal}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Deskripsi</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${formData.get('deskripsi')}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Tindakan Awal</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${formData.get('tindakan_sementara') || '-'}</td></tr>
        </table>
        ${fotoUrl ? `<p><a href="${fotoUrl}" style="background-color: #0284c7; color: white; padding: 10px 15px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 15px;">Lihat Foto Kejadian</a></p>` : ''}
      `;

      await transporter.sendMail({
        from: `"Sistem K3 PRTPP" <${process.env.EMAIL_USER}>`,
        to: process.env.EMAIL_USER, 
        subject: `[K3 ALERT] ${jenisInsiden} - ${lokasiKejadian}`,
        html: htmlEmail
      });
    }

  } catch (error) {
    console.error("Gagal mengirim notifikasi darurat:", error);
  }
  // ====================================================================

  revalidatePath('/dashboard');
  revalidatePath('/admin');
  return { success: true };
}


export async function saveHasilInduksi(skor: number, isLulus: boolean) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'User tidak ditemukan' };

  // ====================================================
  // BLOK KEAMANAN: CEK TIPE USER
  // ====================================================
  const { data: profile } = await supabase
    .from('profiles')
    .select('tipe_user')
    .eq('id', user.id)
    .single();

  if (profile?.tipe_user === 'Internal') {
    return { 
      success: false, 
      message: 'Akses Ditolak: Layanan Induksi K3 ini hanya diwajibkan bagi peneliti Eksternal (Non-BRIN).' 
    };
  }
  // ====================================================

  // 1. Simpan riwayat
  const { error: insertError } = await supabase.from('riwayat_induksi').insert({
    user_id: user.id,
    skor_tes: skor,
    status_lulus: isLulus,
  });

  if (insertError) {
    console.error("❌ ERROR INSERT RIWAYAT:", insertError.message);
  }

  // 2. Jika lulus, update profil
  if (isLulus) {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ lulus_k3: true })
      .eq('id', user.id);
    
    // TAMPILKAN ERROR JIKA GAGAL UPDATE
    if (updateError) {
      console.error("❌ ERROR UPDATE PROFILE K3:", updateError.message);
      return { success: false, message: updateError.message };
    }
    
    // Jika berhasil, beri tahu Next.js bahwa data berubah
    revalidatePath('/dashboard');
    revalidatePath('/layanan/induksi');
  }

  return { success: true };
}

export async function submitLembur(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis, silakan login kembali.' };

  // 1. Ambil data profil untuk mengecek status internal/eksternal dan host
  const { data: profile } = await supabase
    .from('profiles')
    .select('tipe_user, host_id')
    .eq('id', user.id)
    .single();

  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');

  // 2. Tentukan Routing Persetujuan
  let p_host = 'Tidak Perlu';
  
  if (isEksternal) {
    p_host = 'Menunggu';
    if (!profile?.host_id) {
      return { success: false, message: 'Akun Anda belum memiliki Host / Pembimbing. Hubungi Admin.' };
    }
  }

  // 3. Validasi Waktu
  const waktuMulai = formData.get('waktu_mulai') as string;
  const waktuSelesai = formData.get('waktu_selesai') as string;

  if (waktuMulai >= waktuSelesai) {
    return { success: false, message: 'Waktu selesai harus lebih dari waktu mulai.' };
  }

  // 4. Simpan ke database
  const { error } = await supabase.from('pengajuan_lembur').insert([{
    user_id: user.id,
    host_id: profile?.host_id,
    tanggal_lembur: formData.get('tanggal_lembur'),
    waktu_mulai: waktuMulai,
    waktu_selesai: waktuSelesai,
    tujuan_lembur: formData.get('tujuan_lembur'),
    persetujuan_host: p_host,
    persetujuan_admin: 'Menunggu', // Admin selalu harus tahu siapa yang lembur
    status_pengajuan: 'Menunggu Persetujuan'
  }]);

  if (error) return { success: false, message: `Gagal mengajukan lembur: ${error.message}` };

  revalidatePath('/layanan');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function updateStatusLembur(
  lemburId: string, 
  peran: 'host' | 'admin', 
  keputusan: 'Disetujui' | 'Ditolak'
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { data: lembur } = await supabase
    .from('pengajuan_lembur')
    .select('*')
    .eq('id', lemburId)
    .single();

  if (!lembur) return { success: false, message: 'Data tidak ditemukan.' };

  let updatePayload: any = {};
  let statusAkhir = lembur.status_pengajuan;

  // Logika Persetujuan Berdasarkan Peran
  if (peran === 'host') {
    updatePayload.persetujuan_host = keputusan;
    // Jika Host menolak, ajuan langsung gagal dan tidak perlu ke Admin
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
      updatePayload.persetujuan_admin = 'Ditolak';
    }
  } 
  else if (peran === 'admin') {
    updatePayload.persetujuan_admin = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
    } else {
      // Jika disetujui Admin, cek apakah Host juga sudah setuju
      if (lembur.persetujuan_host === 'Disetujui' || lembur.persetujuan_host === 'Tidak Perlu') {
        statusAkhir = 'Disetujui';
      }
    }
  }

  updatePayload.status_pengajuan = statusAkhir;

  const { error } = await supabase
    .from('pengajuan_lembur')
    .update(updatePayload)
    .eq('id', lemburId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin');
  return { success: true };
}

export async function submitPerpanjangan(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis, silakan login kembali.' };

  // 1. Ambil data profil untuk menentukan Host
  const { data: profile } = await supabase
    .from('profiles')
    .select('tipe_user, host_id')
    .eq('id', user.id)
    .single();

  // ====================================================
  // BLOK KEAMANAN: CEK TIPE USER
  // ====================================================
  if (profile?.tipe_user === 'Internal') {
    return { 
      success: false, 
      message: 'Akses Ditolak: Layanan perpanjangan riset ini hanya diperuntukkan bagi peneliti Eksternal (Non-BRIN).' 
    };
  }
  // ====================================================

  const isEksternal = true; // Sudah pasti eksternal karena internal sudah di-filter di atas

  // 2. Routing Persetujuan
  let p_host = 'Menunggu';
  if (!profile?.host_id) {
    return { success: false, message: 'Akun Anda belum memiliki Host / Pembimbing. Hubungi Admin.' };
  }

  // 3. Validasi Tanggal
  const tglLama = formData.get('tanggal_berakhir_lama') as string;
  const tglBaru = formData.get('tanggal_berakhir_baru') as string;

  if (new Date(tglBaru) <= new Date(tglLama)) {
    return { success: false, message: 'Tanggal perpanjangan baru harus lebih lama dari batas waktu sebelumnya.' };
  }

  // 4. Simpan ke database
  const { error } = await supabase.from('pengajuan_perpanjangan').insert([{
    user_id: user.id,
    host_id: profile?.host_id,
    tanggal_berakhir_lama: tglLama,
    tanggal_berakhir_baru: tglBaru,
    alasan_perpanjangan: formData.get('alasan_perpanjangan'),
    target_capaian: formData.get('target_capaian'),
    persetujuan_host: p_host,
    persetujuan_admin: 'Menunggu',
    status_pengajuan: 'Menunggu Persetujuan'
  }]);

  if (error) return { success: false, message: `Gagal mengajukan perpanjangan: ${error.message}` };

  revalidatePath('/layanan');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function updateStatusPerpanjangan(
  perpanjanganId: string, 
  peran: 'host' | 'admin', 
  keputusan: 'Disetujui' | 'Ditolak'
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { data: perpanjangan } = await supabase
    .from('pengajuan_perpanjangan')
    .select('*')
    .eq('id', perpanjanganId)
    .single();

  if (!perpanjangan) return { success: false, message: 'Data tidak ditemukan.' };

  let updatePayload: any = {};
  let statusAkhir = perpanjangan.status_pengajuan;

  // Logika Persetujuan Berdasarkan Peran
  if (peran === 'host') {
    updatePayload.persetujuan_host = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
      updatePayload.persetujuan_admin = 'Ditolak';
    }
  } 
  else if (peran === 'admin') {
    updatePayload.persetujuan_admin = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
    } else {
      if (perpanjangan.persetujuan_host === 'Disetujui' || perpanjangan.persetujuan_host === 'Tidak Perlu') {
        statusAkhir = 'Disetujui';
      }
    }
  }

  updatePayload.status_pengajuan = statusAkhir;

  const { error } = await supabase
    .from('pengajuan_perpanjangan')
    .update(updatePayload)
    .eq('id', perpanjanganId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin/layanan');
  return { success: true };
}

export async function submitBebasLab(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, message: 'Sesi habis.' };

  const { data: profile } = await supabase.from('profiles').select('tipe_user, host_id').eq('id', user.id).single();
  
  // ====================================================
  // BLOK KEAMANAN: CEK TIPE USER
  // ====================================================
  if (profile?.tipe_user === 'Internal') {
    return { 
      success: false, 
      message: 'Akses Ditolak: Layanan Bebas Lab ini hanya diperuntukkan bagi peneliti Eksternal (Non-BRIN).' 
    };
  }
  // ====================================================

  let p_host = 'Menunggu';
  if (!profile?.host_id) return { success: false, message: 'Host belum diatur.' };

  const { error } = await supabase.from('pengajuan_bebas_lab').insert([{
    user_id: user.id,
    host_id: profile?.host_id,
    tanggal_selesai: formData.get('tanggal_selesai'),
    cek_kebersihan: formData.get('cek_kebersihan') === 'on',
    cek_alat_bahan: formData.get('cek_alat_bahan') === 'on',
    cek_data_laporan: formData.get('cek_data_laporan') === 'on',
    persetujuan_host: p_host,
    persetujuan_admin: 'Menunggu',
    status_pengajuan: 'Menunggu Persetujuan'
  }]);

  if (error) return { success: false, message: error.message };
  revalidatePath('/layanan');
  return { success: true };
}

export async function updateStatusBebasLab(
  bebasLabId: string, 
  peran: 'host' | 'admin', 
  keputusan: 'Disetujui' | 'Ditolak'
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { data: pengajuan } = await supabase
    .from('pengajuan_bebas_lab')
    .select('*')
    .eq('id', bebasLabId)
    .single();

  if (!pengajuan) return { success: false, message: 'Data tidak ditemukan.' };

  let updatePayload: any = {};
  let statusAkhir = pengajuan.status_pengajuan;

  // Logika Persetujuan Berdasarkan Peran
  if (peran === 'host') {
    updatePayload.persetujuan_host = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
      updatePayload.persetujuan_admin = 'Ditolak';
    }
  } 
  else if (peran === 'admin') {
    updatePayload.persetujuan_admin = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
    } else {
      // Jika Admin Setuju, dan Host juga sudah Setuju (atau Tidak Perlu)
      if (pengajuan.persetujuan_host === 'Disetujui' || pengajuan.persetujuan_host === 'Tidak Perlu') {
        statusAkhir = 'Disetujui';

        // ========================================================
        // 1. OTOMASI: GENERATE NOMOR URUT SURAT TAHUNAN
        // ========================================================
        const currentYear = new Date().getFullYear();
        
        // Hitung berapa surat bebas lab yang sudah disetujui tahun ini
        const { count, error: countError } = await supabase
          .from('pengajuan_bebas_lab')
          .select('id', { count: 'exact' })
          .eq('status_pengajuan', 'Disetujui')
          .gte('created_at', `${currentYear}-01-01T00:00:00Z`)
          .lte('created_at', `${currentYear}-12-31T23:59:59Z`);

        if (!countError) {
          // Masukkan nomor urut ke dalam payload (jumlah saat ini + 1)
          updatePayload.nomor_urut = (count || 0) + 1;
        } else {
          console.error("Gagal menghitung nomor urut:", countError.message);
        }

        // ========================================================
        // 2. OTOMASI: NONAKTIFKAN AKUN USER SETELAH BEBAS LAB SELESAI
        // ========================================================
        const { error: errorProfile } = await supabase
          .from('profiles')
          .update({ status_akun: 'Nonaktif' })
          .eq('id', pengajuan.user_id);
          
        if (errorProfile) {
          console.error("Gagal menonaktifkan akun:", errorProfile.message);
        }
      }
    }
  }

  updatePayload.status_pengajuan = statusAkhir;

  const { error } = await supabase
    .from('pengajuan_bebas_lab')
    .update(updatePayload)
    .eq('id', bebasLabId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin/layanan');
  return { success: true };
}

export async function updateStatusK3(laporanId: string, statusBaru: 'Menunggu Tindakan' | 'Selesai') {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { error } = await supabase
    .from('laporan_k3')
    .update({ status_laporan: statusBaru })
    .eq('id', laporanId);

  if (error) {
    return { success: false, message: error.message };
  }

  // Segarkan halaman dasbor admin agar perubahan langsung terlihat
  revalidatePath('/admin/layanan');
  return { success: true };
}