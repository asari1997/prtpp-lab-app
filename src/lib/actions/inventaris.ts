// src/lib/actions/inventaris.ts
'use server';

import { createClient } from '../supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export async function upsertInventaris(formData: FormData, id?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi habis, silakan login kembali.' };

  // 1. Ambil Profil User untuk Cek Otoritas
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, tipe_user')
    .eq('id', user.id)
    .single();

  const isAdmin = profile?.role === 'admin' || profile?.role === 'superadmin';
  const isInternal = profile?.tipe_user?.toLowerCase().includes('internal');

  if (!isAdmin && !isInternal) {
    return { success: false, message: 'Akses ditolak. Hanya admin dan periset internal yang dapat menambah inventaris.' };
  }

  // 2. Logika Penentuan Kepemilikan (PENTING)
  let kategoriKepemilikan = formData.get('kategori_kepemilikan') as string;
  let pemilikId = null;

  if (isAdmin) {
    // Jika Admin, dia bisa menentukan ini milik lab atau proyek pribadi/orang lain
    // Jika memilih Pribadi, kita tetapkan pemiliknya adalah user yang sedang login (bisa dikembangkan nanti pakai dropdown pilih user)
    pemilikId = kategoriKepemilikan === 'Pribadi/Proyek' ? user.id : null;
  } else {
    // Jika Periset Internal biasa, PAKSA statusnya jadi 'Pribadi/Proyek' dan set pemiliknya ke dia sendiri
    kategoriKepemilikan = 'Pribadi/Proyek';
    pemilikId = user.id;
  }

  // 3. Proses Upload Gambar (Menggunakan ArrayBuffer agar stabil)
  const fileGambar = formData.get('gambar') as File | null;
  let gambarUrl = (formData.get('gambar_lama') as string) || null;

  if (fileGambar && fileGambar.size > 0) {
    try {
      const fileExt = fileGambar.name.split('.').pop();
      const fileName = `inv-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const arrayBuffer = await fileGambar.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('katalog-gambar') // Menggunakan bucket yang sama dengan katalog alat
        .upload(fileName, arrayBuffer, { contentType: fileGambar.type, upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage.from('katalog-gambar').getPublicUrl(fileName);
        gambarUrl = data.publicUrl;
      } else {
        console.error("Gagal Upload Gambar Inventaris:", uploadError.message);
      }
    } catch (e) {
      console.error("Error Proses Gambar:", e);
    }
  }

  // 4. Susun Data dan Simpan
  const dataInventaris = {
    nama_barang: formData.get('nama_barang') as string,
    kategori: formData.get('kategori') as string,
    kategori_kepemilikan: kategoriKepemilikan,
    pemilik_id: pemilikId,
    stok: Number(formData.get('stok')),
    satuan: formData.get('satuan') as string,
    lokasi_simpan: formData.get('lokasi_simpan') as string,
    deskripsi: formData.get('deskripsi') as string,
    gambar: gambarUrl
  };

  const result = id 
    ? await supabase.from('katalog_inventaris').update(dataInventaris).eq('id', id)
    : await supabase.from('katalog_inventaris').insert([dataInventaris]);

  if (result.error) return { success: false, message: result.error.message };
  
  // Refresh halaman terkait
  revalidatePath('/inventaris');
  revalidatePath('/dashboard');
  revalidatePath('/admin/inventaris');
  
  return { success: true };
}

export async function submitPengajuan(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Anda harus masuk untuk mengajukan permintaan.' };

  const inventaris_id = formData.get('inventaris_id') as string;
  const jumlah_diminta = Number(formData.get('jumlah_diminta'));
  const tujuan_penggunaan = formData.get('tujuan_penggunaan') as string;

  if (jumlah_diminta <= 0) return { success: false, message: 'Jumlah permintaan tidak valid.' };

  // 1. Ambil data profil pemohon
  const { data: profile } = await supabase
    .from('profiles')
    .select('tipe_user, host_id')
    .eq('id', user.id)
    .single();

  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');

  // 2. Cek ketersediaan stok & Ambil ID Pemilik dari katalog
  const { data: barang } = await supabase
    .from('katalog_inventaris')
    .select('stok, nama_barang, pemilik_id') // <-- TAMBAHAN: Tarik pemilik_id
    .eq('id', inventaris_id)
    .single();

  if (!barang) return { success: false, message: 'Barang tidak ditemukan.' };
  if (jumlah_diminta > barang.stok) {
    return { success: false, message: `Stok tidak mencukupi. Stok ${barang.nama_barang} saat ini: ${barang.stok}.` };
  }

  // ========================================================
  // LOGIKA AUTO-ACC MANDIRI: Jika pemohon adalah pemiliknya
  // ========================================================
  const isSelfRequest = barang.pemilik_id === user.id;

  // 3. Tentukan Routing Persetujuan (Smart Routing)
  let p_host = 'Tidak Perlu';
  let p_pemilik = 'Menunggu'; 
  let s_pengajuan = 'Menunggu Persetujuan';

  if (isSelfRequest) {
    // Jika mengajukan punya sendiri, langsung bypass semuanya!
    p_host = 'Tidak Perlu';
    p_pemilik = 'Disetujui';
    s_pengajuan = 'Disetujui';
  } else if (isEksternal) {
    p_host = 'Menunggu';
    if (!profile?.host_id) {
       return { success: false, message: 'Akun Anda belum memiliki Host / Pembimbing yang terdaftar.' };
    }
  }

  // 4. Eksekusi penyimpanan ke tabel pengajuan
  const { error } = await supabase.from('pengajuan_inventaris').insert([{
    inventaris_id,
    pemohon_id: user.id,
    host_id: profile?.host_id,
    jumlah_diminta,
    tujuan_penggunaan,
    persetujuan_host: p_host,
    persetujuan_pemilik: p_pemilik,
    status_pengajuan: s_pengajuan // Menggunakan status dinamis
  }]);

  if (error) return { success: false, message: `Gagal mengajukan: ${error.message}` };

  // ========================================================
  // PEMOTONGAN STOK INSTAN (Hanya untuk Auto-ACC)
  // ========================================================
  if (isSelfRequest) {
    const stokBaru = barang.stok - jumlah_diminta;
    await supabase
      .from('katalog_inventaris')
      .update({ stok: stokBaru })
      .eq('id', inventaris_id);
  }
  
  // Membersihkan cache dasbor agar jumlah stok langsung ter-update di UI
  revalidatePath('/dashboard');
  revalidatePath('/inventaris');

  redirect('/dashboard'); 
}

export async function updateStatusPengajuan(
  pengajuanId: string, 
  peran: 'host' | 'pemilik', 
  keputusan: 'Disetujui' | 'Ditolak'
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  // 1. Ambil data pengajuan (Pastikan pemilik_id ikut dipanggil)
  const { data: pengajuan } = await supabase
    .from('pengajuan_inventaris')
    .select('*, katalog_inventaris(stok, nama_barang, pemilik_id)')
    .eq('id', pengajuanId)
    .single();

  if (!pengajuan) return { success: false, message: 'Data tidak ditemukan.' };

  let updatePayload: any = {};
  let statusAkhir = pengajuan.status_pengajuan;

  // 2. Logika Persetujuan Berdasarkan Peran
  if (peran === 'host') {
    updatePayload.persetujuan_host = keputusan;
    
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
      updatePayload.persetujuan_pemilik = 'Ditolak'; // Jika host nolak, otomatis batal semua
    } else {
      // JIKA HOST ADALAH PEMILIK BARANGNYA JUGA: Bypass (Lewati) persetujuan pemilik
      if (pengajuan.katalog_inventaris.pemilik_id === user.id) {
        updatePayload.persetujuan_pemilik = 'Disetujui';
        statusAkhir = 'Disetujui';
      }
    }
  } 
  
  else if (peran === 'pemilik') {
    updatePayload.persetujuan_pemilik = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
    } else {
      // Jika disetujui pemilik/admin, cek apakah perlu nunggu Host dulu
      if (pengajuan.persetujuan_host === 'Disetujui' || pengajuan.persetujuan_host === 'Tidak Perlu') {
        statusAkhir = 'Disetujui';
      }
    }
  }

  updatePayload.status_pengajuan = statusAkhir;

  // 3. EKSEKUSI PEMOTONGAN STOK (Jika Status Akhir Jadi 'Disetujui')
  if (statusAkhir === 'Disetujui' && pengajuan.status_pengajuan !== 'Disetujui') {
    const stokBaru = pengajuan.katalog_inventaris.stok - pengajuan.jumlah_diminta;
    
    if (stokBaru < 0) {
      return { success: false, message: 'Gagal setuju: Stok mendadak tidak mencukupi.' };
    }

    // Update Stok Barang
    await supabase
      .from('katalog_inventaris')
      .update({ stok: stokBaru })
      .eq('id', pengajuan.inventaris_id);
  }

  // 4. Update Status Pengajuan
  const { error } = await supabase
    .from('pengajuan_inventaris')
    .update(updatePayload)
    .eq('id', pengajuanId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/inventaris');
  return { success: true };
}

// src/lib/actions/inventaris.ts

export async function tandaiBarangDiambil(pengajuanId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  // Update status menjadi Selesai dan catat waktu aktual
  const { error } = await supabase
    .from('pengajuan_inventaris')
    .update({ 
      status_pengajuan: 'Selesai',
      waktu_diambil: new Date().toISOString()
    })
    .eq('id', pengajuanId);

  if (error) return { success: false, message: error.message };

  // Refresh semua halaman agar status langsung berubah
  revalidatePath('/dashboard');
  revalidatePath('/admin/inventaris');
  return { success: true };
}

export async function updateStokAction(id: string, stokBaru: number) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('katalog_inventaris')
    .update({ stok: stokBaru })
    .eq('id', id);

  if (error) return { success: false, message: error.message };
  revalidatePath('/dashboard');
  return { success: true };
}

export async function bulkInsertStokProyek(items: any[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: 'Harus masuk (login) terlebih dahulu.' };
  }

  // Petakan data agar otomatis diset sebagai inventaris proyek milik user yang login
  const payload = items.map(item => ({
    nama_barang: item.nama_barang,
    kategori: item.kategori || 'Umum',
    stok: item.stok || 0,
    satuan: item.satuan || 'Pcs',
    lokasi_simpan: item.lokasi_simpan || '-',
    kategori_kepemilikan: 'Pribadi/Proyek',
    pemilik_id: user.id
  }));

  const { error } = await supabase.from('katalog_inventaris').insert(payload);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath('/dashboard');
  return { success: true };
}