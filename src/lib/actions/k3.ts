// src/lib/actions/k3.ts
'use server';

import { createClient } from '../supabase/server';
import { revalidatePath } from 'next/cache';

export async function submitHasilInduksi(skor: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, message: 'Sesi tidak valid.' };

  // Batas Minimal Kelulusan (Misal: 70)
  const BATAS_LULUS = 70;
  const isLulus = skor >= BATAS_LULUS;

  // 1. Simpan ke tabel riwayat_induksi
  const { error: insertError } = await supabase
    .from('riwayat_induksi')
    .insert({
      user_id: user.id,
      skor_tes: skor,
      status_lulus: isLulus
    });

  if (insertError) return { success: false, message: 'Gagal menyimpan riwayat tes.' };

  // 2. Jika LULUS, update status lulus_k3 di tabel profiles
  if (isLulus) {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ lulus_k3: true })
      .eq('id', user.id);

    if (updateError) return { success: false, message: 'Gagal memperbarui status profil.' };
  }

  // Segarkan halaman dasbor agar banner peringatan K3 hilang
  revalidatePath('/dashboard');
  revalidatePath('/layanan/induksi');

  return { 
    success: true, 
    lulus: isLulus,
    message: isLulus ? 'Selamat! Anda lulus Induksi K3.' : 'Anda belum memenuhi standar kelulusan. Silakan pelajari ulang materi.' 
  };
}