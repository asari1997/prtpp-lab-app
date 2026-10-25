// src/lib/actions/admin.ts
'use server';

import { createClient } from '../supabase/server';
import { revalidatePath } from 'next/cache';

export async function updateStatusReservasi(reservasiId: string, statusBaru: string) {
  const supabase = await createClient();
  
  // 1. Dapatkan data Admin yang sedang mengeksekusi aksi ini
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    return { success: false, message: 'Akses ditolak. Anda bukan Admin.' };
  }

  // 2. Siapkan data yang akan di-update
  const updatePayload: any = { 
    status_reservasi: statusBaru,
    persetujuan_admin: statusBaru,
    // =======================================================================
    // LOGIKA BARU: MEMASTIKAN WAKTU UPDATE SELALU TERCATAT (Untuk Grace Period)
    // =======================================================================
    updated_at: new Date().toISOString()
  };

  if (statusBaru === 'Disetujui' || statusBaru === 'Ditolak') {
    updatePayload.disetujui_oleh = user?.id;
  }

  // 3. Simpan ke database
  const { error } = await supabase
    .from('jadwal_reservasi')
    .update(updatePayload)
    .eq('id', reservasiId);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath('/admin/reservasi');
  revalidatePath('/dashboard');
  revalidatePath('/jadwal');
  return { success: true };
}

export async function upsertAlat(formData: FormData, id?: string) {
  const supabase = await createClient();
  
  // 1. Tangkap Berkas Gambar
  const fileGambar = formData.get('gambar') as File | null;
  let gambarUrl = (formData.get('gambar_lama') as string) || null;

  if (fileGambar && fileGambar.size > 0) {
    try {
      const fileExt = fileGambar.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      
      const arrayBuffer = await fileGambar.arrayBuffer();

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('katalog-gambar')
        .upload(fileName, arrayBuffer, {
          contentType: fileGambar.type,
          upsert: true
        });

      if (!uploadError) {
        const { data } = supabase.storage.from('katalog-gambar').getPublicUrl(fileName);
        gambarUrl = data.publicUrl;
      }
    } catch (e) {
      console.error("🚨 Error Proses Gambar:", e);
    }
  }

  // 2. Ekstraksi Nilai Form secara Mandiri
  const namaAlat = formData.get('nama_alat') as string;
  const kategoriVal = formData.get('kategori') as string;
  const lokasiVal = formData.get('lokasi') as string;
  const statusOp = formData.get('status_operasional') as string;
  const spekLabel = formData.get('spek_label') as string;
  const spekValue = formData.get('spek_value') as string;

  // 3. Tangkap Nilai Checkbox Aturan Bisnis & Multi-hari
  const wajibAccAdmin = formData.get('wajib_acc_admin') === 'on';
  const bisaDigunakanBersama = formData.get('bisa_digunakan_bersama') === 'on';
  const izinMultihari = formData.get('izin_multihari') === 'on';
  const maksimalHariRaw = formData.get('maksimal_hari_reservasi');
  const maksimalHari = maksimalHariRaw ? parseInt(maksimalHariRaw as string, 10) : 1;
  const isTanpaBooking = formData.get('is_tanpa_booking') === 'on';

  // =========================================================================
  // PERBAIKAN: EKSTRAKSI PARAMETER LOGBOOK YANG KOKOH
  // =========================================================================
  let parameter_logbook: string[] = [];
  
  // Ambil semua entitas dengan name="parameter_logbook"
  const rawParams = formData.getAll('parameter_logbook');
  
  // Bersihkan dari input hidden yang kosong
  const validParams = rawParams.map(p => p.toString()).filter(p => p.trim() !== '');

  if (validParams.length === 1 && validParams[0].startsWith('[')) {
    // Skenario 1: Disubmit sebagai satu kesatuan String JSON (Dari React State)
    try {
      parameter_logbook = JSON.parse(validParams[0]);
    } catch (e) {
      console.error("Gagal parse JSON parameter logbook", e);
    }
  } else if (validParams.length > 0) {
    // Skenario 2: Disubmit sebagai multiple input berulang (<input name="parameter_logbook" />)
    parameter_logbook = validParams;
  }
  // =========================================================================

  // 4. Susun Objek Spesifikasi
  const spesifikasiObj: any = { 
    desc: formData.get('deskripsi') as string,
    gambar: gambarUrl 
  };

  if (spekLabel && spekValue) {
    spesifikasiObj.spekKunci = { label: spekLabel, value: spekValue };
  }

  // 5. Rakit Payload Database
  const dataAlat = {
    nama_alat: namaAlat,
    kategori: kategoriVal,
    lokasi: lokasiVal,
    status_operasional: statusOp,
    spesifikasi: spesifikasiObj,
    parameter_logbook: parameter_logbook,      // Data array murni siap masuk DB
    wajib_acc_admin: wajibAccAdmin,          
    bisa_digunakan_bersama: bisaDigunakanBersama, 
    izin_multihari: izinMultihari,              
    maksimal_hari_reservasi: maksimalHari,      
    is_tanpa_booking: isTanpaBooking            
  };

  // 6. Simpan ke Database
  const result = id 
    ? await supabase.from('katalog_alat').update(dataAlat).eq('id', id)
    : await supabase.from('katalog_alat').insert([dataAlat]);

  if (result.error) return { success: false, message: result.error.message };
  
  // 7. LOGIKA SINKRONISASI MASTER DATA (AUTO-POPULATE)
  try {
    if (kategoriVal) {
      const trimmedKategori = kategoriVal.trim();
      const { data: existKat } = await supabase
        .from('master_data')
        .select('id')
        .eq('kategori', 'KATEGORI_ALAT')
        .ilike('nilai', trimmedKategori)
        .maybeSingle();
        
      if (!existKat && trimmedKategori !== '') {
        await supabase.from('master_data').insert([{ kategori: 'KATEGORI_ALAT', nilai: trimmedKategori }]);
      }
    }

    if (lokasiVal) {
      const trimmedLokasi = lokasiVal.trim();
      const { data: existLok } = await supabase
        .from('master_data')
        .select('id')
        .eq('kategori', 'LOKASI_LAB')
        .ilike('nilai', trimmedLokasi)
        .maybeSingle();
        
      if (!existLok && trimmedLokasi !== '') {
        await supabase.from('master_data').insert([{ kategori: 'LOKASI_LAB', nilai: trimmedLokasi }]);
      }
    }
  } catch (syncError) {
    console.error("Gagal sinkronisasi master data (Alat):", syncError);
  }

  revalidatePath('/');
  revalidatePath('/admin/katalog');
  
  return { success: true };
}

export async function hapusAlat(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('katalog_alat').delete().eq('id', id);
  if (error) return { success: false, message: error.message };
  revalidatePath('/');
  revalidatePath('/admin/katalog');
  return { success: true };
}

export async function verifikasiAkun(userId: string, statusBaru: string) {
  const supabase = await createClient();
  
  // 1. Verifikasi Akses Admin/Superadmin
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user?.id)
    .single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    return { success: false, message: 'Akses ditolak. Anda tidak memiliki izin.' };
  }

  // 2. Ambil data target user yang akan diverifikasi
  const { data: targetUser, error: fetchError } = await supabase
    .from('profiles')
    .select('tipe_user, asal_kelris')
    .eq('id', userId)
    .single();

  if (fetchError) {
    return { success: false, message: 'Gagal membaca data periset.' };
  }

  // 3. Update Status Akun
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ status_akun: statusBaru })
    .eq('id', userId);

  if (updateError) {
    return { success: false, message: updateError.message };
  }

  // =========================================================================
  // 4. LOGIKA AUTO-INSERT KE MASTER DATA
  // =========================================================================
  // Hanya dijalankan jika akun DIAKTIFKAN, tipe usernya INTERNAL, dan ada isian KELRIS
  if (statusBaru === 'Aktif' && targetUser?.tipe_user?.toLowerCase().includes('internal') && targetUser?.asal_kelris) {
    const kelrisUsulan = targetUser.asal_kelris.trim();

    // Cek apakah Kelris tersebut sudah ada di master_data (case-insensitive)
    const { data: existingKelris } = await supabase
      .from('master_data')
      .select('id')
      .eq('kategori', 'KELOMPOK_RISET')
      .ilike('nilai', kelrisUsulan)
      .maybeSingle();

    // Jika belum ada, tambahkan sebagai Kelris baru
    if (!existingKelris && kelrisUsulan !== '') {
      await supabase.from('master_data').insert([{ 
        kategori: 'KELOMPOK_RISET', 
        nilai: kelrisUsulan 
      }]);
    }
  }

  // Segarkan halaman dashboard admin
  revalidatePath('/admin/users');
  return { success: true };
}

export async function toggleAccAdmin(statusSaatIni: boolean) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'superadmin') {
    return { success: false, message: 'Akses ditolak.' };
  }

  const { error } = await supabase
    .from('pengaturan_sistem')
    .upsert({ id: 1, wajib_acc_admin: !statusSaatIni });

  if (error) return { success: false, message: error.message };
  
  revalidatePath('/superadmin');
  return { success: true };
}

export async function updateUserRole(userId: string, roleBaru: string) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'superadmin') {
    return { success: false, message: 'Akses ditolak. Hanya Superadmin yang berhak.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role: roleBaru })
    .eq('id', userId);

  if (error) return { success: false, message: error.message };

  revalidatePath('/superadmin');
  return { success: true };
}

export async function addMasterDataAction(kategori: string, nilai: string) {
  const supabase = await createClient();
  const nilaiBersih = nilai.trim();

  if (!nilaiBersih) return { success: false, message: 'Data tidak boleh kosong' };

  const { error } = await supabase.from('master_data').insert([{
    kategori,
    nilai: nilaiBersih,
    is_aktif: true
  }]);

  if (error) {
    if (error.code === '23505') return { success: false, message: `Data "${nilaiBersih}" sudah ada di kategori ini.` };
    return { success: false, message: error.message };
  }

  revalidatePath('/superadmin');
  return { success: true };
}

export async function deleteMasterDataAction(id: string) {
  const supabase = await createClient();
  
  const { error } = await supabase.from('master_data').delete().eq('id', id);
  
  if (error) return { success: false, message: error.message };

  revalidatePath('/superadmin');
  return { success: true };
}
export async function setKuotaKelris(formData: FormData) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'superadmin') {
    return { success: false, message: 'Akses ditolak. Hanya Superadmin yang berhak.' };
  }

  const nama_kelris = formData.get('nama_kelris') as string;
  
  // Ekstrak semua input yang berawalan "kuota_" menjadi objek JSON
  const kuota_jenjang: Record<string, number> = {};
  
  formData.forEach((value, key) => {
    if (key.startsWith('kuota_')) {
      const jenjang = key.replace('kuota_', '');
      kuota_jenjang[jenjang] = parseInt(value as string) || 0;
    }
  });

  const { error } = await supabase
    .from('kuota_kelris')
    .upsert(
      { nama_kelris, kuota_jenjang, updated_at: new Date().toISOString() }, 
      { onConflict: 'nama_kelris' }
    );

  if (error) {
    console.error("🚨 Error Upsert Kuota:", error.message);
    return { success: false, message: error.message };
  }

  revalidatePath('/superadmin');
  return { success: true };
}

export async function bulkInsertInventaris(items: any[]) {
  const supabase = await createClient();

  // 1. Validasi peran admin
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, message: 'Anda harus masuk terlebih dahulu.' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    return { success: false, message: 'Akses ditolak.' };
  }

  // 2. Pemetaan & sanitasi data (termasuk stok_minimum)
  const formattedItems = items.map((item) => ({
    nama_barang: item.nama_barang,
    kategori: item.kategori || 'Lainnya',
    stok: Number(item.stok) || 0,
    stok_minimum: item.stok_minimum !== undefined ? Number(item.stok_minimum) : 5,
    satuan: item.satuan || 'pcs',
    lokasi_simpan: item.lokasi_simpan || 'Lab Utama',
    kategori_kepemilikan: 'Fasilitas Lab',
    pemilik_id: null, // Fasilitas Lab tidak memiliki pemilik personal
  }));

  // 3. Insert massal ke katalog_inventaris
  const { data: insertedData, error } = await supabase
    .from('katalog_inventaris')
    .insert(formattedItems)
    .select('id, stok');

  if (error) {
    return { success: false, message: error.message };
  }

  // 4. Catat log riwayat stok awal untuk barang-barang baru
  if (insertedData && insertedData.length > 0) {
    const logs = insertedData.map((barang) => ({
      inventaris_id: barang.id,
      user_id: user.id,
      stok_sebelum: 0,
      stok_sesudah: barang.stok,
      perubahan: barang.stok,
      keterangan: 'Stok Awal (Bulk Upload CSV)',
    }));

    await supabase.from('log_stok_inventaris').insert(logs);
  }

  revalidatePath('/admin/inventaris');
  revalidatePath('/inventaris');

  return { success: true };
}