// src/app/api/cron/reminders/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';
import { kirimNotifikasiUser } from '../../../../lib/push';

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createClient();
  const sekarang = new Date();

  // Rentang 5 s.d 20 menit sebelum jadwal mulai
  const batasAwal = new Date(sekarang.getTime() + 5 * 60 * 1000).toISOString();
  const batasAkhir = new Date(sekarang.getTime() + 20 * 60 * 1000).toISOString();

  // Ambil reservasi yang disetujui, belum mulai, dan belum pernah dikirimi notif
  const { data: jadwalMendatang, error } = await supabase
    .from('jadwal_reservasi')
    .select('id, user_id, waktu_mulai_rencana, katalog_alat(nama_alat)')
    .eq('status_reservasi', 'Disetujui')
    .eq('notifikasi_terkirim', false)
    .gte('waktu_mulai_rencana', batasAwal)
    .lte('waktu_mulai_rencana', batasAkhir);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  let terkirim = 0;
  if (jadwalMendatang && jadwalMendatang.length > 0) {
    for (const item of jadwalMendatang) {
      const waktuMulai = new Date(item.waktu_mulai_rencana).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta'
      });

      await kirimNotifikasiUser(
        item.user_id,
        'Siap Gunakan Alat ⏱️ (15 Menit Lagi)',
        `Sesi ${item.katalog_alat?.nama_alat} akan dimulai pukul ${waktuMulai} WIB. Silakan bersiap di lab.`,
        '/dashboard'
      );

      // Tandai agar tidak terkirim dua kali pada eksekusi cron berikutnya
      await supabase
        .from('jadwal_reservasi')
        .update({ notifikasi_terkirim: true })
        .eq('id', item.id);

      terkirim += 1;
    }
  }

  return NextResponse.json({ success: true, total_notifikasi_terkirim: terkirim });
}