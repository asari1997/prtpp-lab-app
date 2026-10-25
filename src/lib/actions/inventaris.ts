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
    pemilikId = kategoriKepemilikan === 'Pribadi/Proyek' ? user.id : null;
  } else {
    kategoriKepemilikan = 'Pribadi/Proyek';
    pemilikId = user.id;
  }

  // 3. Proses Upload Gambar
  const fileGambar = formData.get('gambar') as File | null;
  let gambarUrl = (formData.get('gambar_lama') as string) || null;

  if (fileGambar && fileGambar.size > 0) {
    try {
      const fileExt = fileGambar.name.split('.').pop();
      const fileName = `inv-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const arrayBuffer = await fileGambar.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('katalog-gambar')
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
    nama_barang: (formData.get('nama_barang') as string)?.replace(/^"|"\$/g, '').trim(),
    kategori: (formData.get('kategori') as string)?.replace(/^"|"\$/g, '').trim(),
    kategori_kepemilikan: kategoriKepemilikan,
    pemilik_id: pemilikId,
    stok: Number(formData.get('stok')),
    satuan: (formData.get('satuan') as string)?.replace(/^"|"\$/g, '').trim(),
    lokasi_simpan: (formData.get('lokasi_simpan') as string)?.replace(/^"|"\$/g, '').trim(),
    deskripsi: formData.get('deskripsi') as string,
    gambar: gambarUrl
  };

  const result = id 
    ? await supabase.from('katalog_inventaris').update(dataInventaris).eq('id', id)
    : await supabase.from('katalog_inventaris').insert([dataInventaris]);

  if (result.error) return { success: false, message: result.error.message };
  
  revalidatePath('/inventaris');
  revalidatePath('/dashboard');
  revalidatePath('/admin/inventaris');
  
  return { success: true };
}

// 1. SUBMIT PENGAJUAN (Auto-ACC HANYA untuk Bahan Pribadi)
export async function submitPengajuan(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Anda harus masuk untuk mengajukan permintaan.' };

  const inventaris_id = formData.get('inventaris_id') as string;
  const jumlah_diminta = Number(formData.get('jumlah_diminta'));
  const tujuan_penggunaan = formData.get('tujuan_penggunaan') as string;

  if (jumlah_diminta <= 0) return { success: false, message: 'Jumlah permintaan tidak valid.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('nama_lengkap, tipe_user, host_id, role')
    .eq('id', user.id)
    .single();

  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');

  const { data: barang } = await supabase
    .from('katalog_inventaris')
    .select('stok, nama_barang, pemilik_id, kategori_kepemilikan, satuan')
    .eq('id', inventaris_id)
    .single();

  if (!barang) return { success: false, message: 'Barang tidak ditemukan.' };
  if (jumlah_diminta > barang.stok) {
    return { success: false, message: `Stok tidak mencukupi. Stok ${barang.nama_barang} saat ini: ${barang.stok}.` };
  }

  // 🔴 PENYESUAIAN: Self-Request HANYA berlaku jika bahan milik sendiri secara personal
  const isOwner = barang.pemilik_id && barang.pemilik_id.toLowerCase() === user.id.toLowerCase();
  const isSelfRequest = Boolean(isOwner);

  let p_host = 'Tidak Perlu';
  let p_pemilik = 'Menunggu'; 
  let s_pengajuan = 'Menunggu Persetujuan';

  if (isSelfRequest) {
    p_host = 'Tidak Perlu';
    p_pemilik = 'Disetujui';
    s_pengajuan = 'Disetujui';
  } else {
    // Untuk bahan Fasilitas Lab atau Bahan Milik Periset Lain:
    if (isEksternal) {
      p_host = 'Menunggu';
      if (!profile?.host_id) {
        return { success: false, message: 'Akun Anda belum memiliki Host / Pembimbing yang terdaftar.' };
      }
    } else {
      // Periset Internal / Admin mengajukan Fasilitas Lab -> Menunggu persetujuan Admin Lab
      p_host = 'Tidak Perlu';
      p_pemilik = 'Menunggu';
    }
  }

  // 1. Simpan Pengajuan
  const { error } = await supabase.from('pengajuan_inventaris').insert([{
    inventaris_id,
    pemohon_id: user.id,
    host_id: profile?.host_id,
    jumlah_diminta,
    tujuan_penggunaan,
    persetujuan_host: p_host,
    persetujuan_pemilik: p_pemilik,
    status_pengajuan: s_pengajuan
  }]);

  if (error) return { success: false, message: `Gagal mengajukan: ${error.message}` };

  // 2. POTONG STOK & CATAT LOG HANYA JIKA SELF-REQUEST (Bahan Pribadi)
  if (s_pengajuan === 'Disetujui') {
    const stokBaru = Math.max(0, Number(barang.stok) - jumlah_diminta);
    
    await supabase
      .from('katalog_inventaris')
      .update({ stok: stokBaru })
      .eq('id', inventaris_id);

    await supabase.from('log_stok_inventaris').insert([{
      inventaris_id,
      user_id: user.id,
      stok_sebelum: barang.stok,
      stok_sesudah: stokBaru,
      perubahan: -jumlah_diminta,
      keterangan: 'Pengajuan Mandiri'
    }]);
  }
  
  revalidatePath('/dashboard');
  revalidatePath('/inventaris');
  revalidatePath('/admin/inventaris');

  return { success: true };
}

// 2. UPDATE STATUS PENGAJUAN (Setuju / Tolak oleh Host/Admin)
export async function updateStatusPengajuan(
  pengajuanId: string, 
  peran: 'host' | 'pemilik', 
  keputusan: 'Disetujui' | 'Ditolak'
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { data: pengajuan } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      pemohon:pemohon_id(nama_lengkap),
      katalog_inventaris(id, stok, nama_barang, pemilik_id, satuan)
    `)
    .eq('id', pengajuanId)
    .single();

  if (!pengajuan) return { success: false, message: 'Data tidak ditemukan.' };

  let updatePayload: any = {};
  let statusAkhir = pengajuan.status_pengajuan;

  if (peran === 'host') {
    updatePayload.persetujuan_host = keputusan;
    
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
      updatePayload.persetujuan_pemilik = 'Ditolak';
    } else {
      // 🔴 PENYESUAIAN: Host menyetujui HANYA jika bahan tersebut adalah BUKAN Fasilitas Lab dan milik Host sendiri.
      const isOwner = pengajuan.katalog_inventaris?.pemilik_id && pengajuan.katalog_inventaris?.pemilik_id === user.id;

      if (isOwner) {
        updatePayload.persetujuan_pemilik = 'Disetujui';
        statusAkhir = 'Disetujui';
      }
      // Jika Fasilitas Lab, persetujuan_pemilik tetap 'Menunggu' (Admin Lab harus menyetujui terpisah)
    }
  } 
  else if (peran === 'pemilik') {
    updatePayload.persetujuan_pemilik = keputusan;
    if (keputusan === 'Ditolak') {
      statusAkhir = 'Ditolak';
    } else {
      // Verifikasi apakah persetujuan Host sudah rampung (atau tidak perlu)
      if (pengajuan.persetujuan_host === 'Disetujui' || pengajuan.persetujuan_host === 'Tidak Perlu') {
        statusAkhir = 'Disetujui';
      }
    }
  }

  updatePayload.status_pengajuan = statusAkhir;

  // EKSEKUSI PEMOTONGAN STOK & CATAT LOG
  if (statusAkhir === 'Disetujui' && pengajuan.status_pengajuan !== 'Disetujui') {
    const stokSaatIni = Number(pengajuan.katalog_inventaris.stok);
    const jumlahDiminta = Number(pengajuan.jumlah_diminta);
    const stokBaru = stokSaatIni - jumlahDiminta;
    
    if (stokBaru < 0) {
      return { success: false, message: 'Gagal setuju: Stok saat ini tidak mencukupi.' };
    }

    // 1. Potong Stok
    const { error: errUpdateStok } = await supabase
      .from('katalog_inventaris')
      .update({ stok: stokBaru })
      .eq('id', pengajuan.inventaris_id);

    if (errUpdateStok) {
      return { success: false, message: `Gagal memotong stok: ${errUpdateStok.message}` };
    }

    // 2. Catat Log Riwayat dengan User ID Pemohon
    await supabase.from('log_stok_inventaris').insert([{
      inventaris_id: pengajuan.inventaris_id,
      user_id: pengajuan.pemohon_id,
      stok_sebelum: stokSaatIni,
      stok_sesudah: stokBaru,
      perubahan: -jumlahDiminta,
      keterangan: 'Pengajuan Disetujui'
    }]);
  }

  const { error } = await supabase
    .from('pengajuan_inventaris')
    .update(updatePayload)
    .eq('id', pengajuanId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/inventaris');
  revalidatePath('/admin/inventaris');
  return { success: true };
}

export async function tandaiBarangDiambil(pengajuanId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  const { error } = await supabase
    .from('pengajuan_inventaris')
    .update({ 
      status_pengajuan: 'Selesai',
      waktu_diambil: new Date().toISOString()
    })
    .eq('id', pengajuanId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/dashboard');
  revalidatePath('/admin/inventaris');
  return { success: true };
}

// 1. UPDATE STOK MANUAL (EDIT STOK MODAL)
export async function updateStokAction(id: string, stokBaru: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Tidak ada akses.' };

  // Ambil stok lama
  const { data: barang } = await supabase
    .from('katalog_inventaris')
    .select('stok, satuan')
    .eq('id', id)
    .single();

  if (!barang) return { success: false, message: 'Barang tidak ditemukan.' };

  const stokLama = Number(barang.stok);
  const selisih = stokBaru - stokLama;

  if (selisih === 0) return { success: true }; // Tidak ada perubahan

  // Update stok
  const { error } = await supabase
    .from('katalog_inventaris')
    .update({ stok: stokBaru })
    .eq('id', id);

  if (error) return { success: false, message: error.message };

  // Catat Log Riwayat Edit Manual
  const ketText = selisih > 0 ? 'Penyesuaian Stok (Restock)' : 'Penyesuaian Stok (Pengurangan)';
  await supabase.from('log_stok_inventaris').insert([{
    inventaris_id: id,
    user_id: user.id,
    stok_sebelum: stokLama,
    stok_sesudah: stokBaru,
    perubahan: selisih,
    keterangan: ketText
  }]);

  revalidatePath('/dashboard');
  revalidatePath('/inventaris');
  revalidatePath('/admin/inventaris');
  return { success: true };
}

// ACTION BARU: Hapus Bahan Proyek Milik Sendiri
export async function deleteStokProyek(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: 'Harus masuk (login) terlebih dahulu.' };
  }

  const { error } = await supabase
    .from('katalog_inventaris')
    .delete()
    .eq('id', id)
    .eq('pemilik_id', user.id);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath('/dashboard');
  revalidatePath('/inventaris');
  return { success: true };
}

// ACTION BULK INSERT DENGAN DUKUNGAN TIPE KEPEMILIKAN
export async function bulkInsertStokProyek(
  items: any[], 
  kategoriKepemilikan: 'Fasilitas Lab' | 'Pribadi/Proyek' = 'Fasilitas Lab'
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: 'Harus masuk (login) terlebih dahulu.' };
  }

  // Sanitasi karakter kutip ganda tersembunyi
  const cleanString = (val: any) =>
    typeof val === 'string'
      ? val.replace(/^"|"$/g, '').trim()
      : val;

  const payload = items.map(item => ({
    nama_barang: cleanString(item.nama_barang),
    kategori: cleanString(item.kategori) || 'Lainnya',
    stok: item.stok || 0,
    stok_minimum: item.stok_minimum || 5,
    satuan: cleanString(item.satuan) || 'Pcs',
    lokasi_simpan: cleanString(item.lokasi_simpan) || 'Lab Utama',
    kategori_kepemilikan: kategoriKepemilikan, // 👈 Dinamis sesuai pemanggil
    pemilik_id: kategoriKepemilikan === 'Fasilitas Lab' ? null : user.id // null untuk fasilitas lab
  }));

  const { error } = await supabase.from('katalog_inventaris').insert(payload);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath('/dashboard');
  revalidatePath('/inventaris');
  revalidatePath('/admin/inventaris');
  return { success: true };
}