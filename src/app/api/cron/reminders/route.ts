// src/app/api/cron/reminders/route.ts
import { NextResponse } from 'next/server';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { kirimNotifikasiUser } from '../../../../lib/push';

export const revalidate = 0;

// Helper untuk inisialisasi Client Supabase Admin (Bypass RLS)
function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    console.error("🚨 SUPABASE_SERVICE_ROLE_KEY belum diatur di .env");
    return null;
  }

  return createSupabaseAdmin(supabaseUrl, serviceRoleKey);
}

export async function GET(req: Request) {
  // 1. Verifikasi Keamanan Token Cron
  const authHeader = req.headers.get('authorization');
  const expectedSecret = process.env.CRON_SECRET || 'prtpp_cron_key_98231';

  // Ambil query parameter 'key' dari URL
  const { searchParams } = new URL(req.url);
  const queryKey = searchParams.get('key');

  // Izinkan jika cocok via Authorization Header (Bearer) ATAU via Query URL (?key=...)
  const isAuthorized = 
    authHeader === `Bearer ${expectedSecret}` || 
    queryKey === expectedSecret;

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Database Admin Client Error' }, { status: 500 });
  }

  const sekarang = new Date();
  const sekarangISO = sekarang.toISOString();

  // =========================================================================
  // TUGAS 1: AUTO-EXPIRE PENGAJUAN PENDING YANG KADALUARSA
  // =========================================================================
  let totalExpired = 0;
  try {
    // Cari semua reservasi pending yang waktu mulainya sudah lewat
    const { data: pendingExpired } = await supabase
      .from('jadwal_reservasi')
      .select('id, user_id, katalog_alat(nama_alat)')
      .eq('status_reservasi', 'Menunggu Persetujuan')
      .lt('waktu_mulai_rencana', sekarangISO);

    if (pendingExpired && pendingExpired.length > 0) {
      const expiredIds = pendingExpired.map((p) => p.id);

      await supabase
        .from('jadwal_reservasi')
        .update({
          status_reservasi: 'Dibatalkan',
          persetujuan_admin: 'Ditolak',
          catatan_admin: 'Gugur otomatis oleh sistem karena melewati batas waktu mulai tanpa persetujuan.'
        })
        .in('id', expiredIds);

      // Kirim Notifikasi Gugur ke Pemohon
      for (const item of pendingExpired) {
        try {
          await kirimNotifikasiUser(
            item.user_id,
            'Pengajuan Reservasi Gugur ⚠️',
            `Ajuan instrumen ${item.katalog_alat?.nama_alat || 'alat'} Anda dibatalkan otomatis karena melewati batas waktu mulai tanpa konfirmasi.`,
            '/dashboard'
          );
        } catch (err) {
          console.error('Gagal kirim notif expire:', err);
        }
      }
      totalExpired = expiredIds.length;
    }
  } catch (errAutoExpire) {
    console.error('Error saat jalankan auto-expire:', errAutoExpire);
  }

  // =========================================================================
  // TUGAS 2: KIRIM NOTIFIKASI H-15 MENIT SEBELUM JADWAL MULAI
  // =========================================================================
  let totalReminderTerkirim = 0;

  // Rentang waktu pencarian: 5 s.d 20 menit dari sekarang
  const batasAwal = new Date(sekarang.getTime() + 5 * 60 * 1000).toISOString();
  const batasAkhir = new Date(sekarang.getTime() + 20 * 60 * 1000).toISOString();

  const { data: jadwalMendatang, error: errReminders } = await supabase
    .from('jadwal_reservasi')
    .select('id, user_id, waktu_mulai_rencana, katalog_alat(nama_alat)')
    .eq('status_reservasi', 'Disetujui')
    .or('notifikasi_terkirim.is.null,notifikasi_terkirim.eq.false') // Lebih aman mengatasi field null/false
    .gte('waktu_mulai_rencana', batasAwal)
    .lte('waktu_mulai_rencana', batasAkhir);

  if (errReminders) {
    console.error('Error query reminder cron:', errReminders);
    return NextResponse.json({ 
      success: false, 
      auto_expired_count: totalExpired,
      error: errReminders.message 
    }, { status: 500 });
  }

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
        `Sesi ${item.katalog_alat?.nama_alat || 'peminjaman'} akan dimulai pukul ${waktuMulai} WIB. Silakan bersiap di lab.`,
        '/dashboard'
      );

      // Tandai agar tidak terkirim dua kali
      await supabase
        .from('jadwal_reservasi')
        .update({ notifikasi_terkirim: true })
        .eq('id', item.id);

      totalReminderTerkirim += 1;
    }
  }

  return NextResponse.json({
    success: true,
    auto_expired_count: totalExpired,
    total_notifikasi_terkirim: totalReminderTerkirim
  });
}