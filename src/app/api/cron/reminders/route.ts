// src/app/api/cron/reminders/route.ts
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { kirimNotifikasiUser } from '../../../../lib/push';

export const revalidate = 0;

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("🚨 Configuration Error: Supabase URL/Key missing.");
    return null;
  }

  return createSupabaseAdmin(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function parseToWibTimestamp(dateStr: string): number {
  if (!dateStr) return 0;
  let cleanStr = dateStr.trim();
  if (cleanStr.includes(' ')) {
    cleanStr = cleanStr.replace(' ', 'T');
  }
  if (!cleanStr.includes('+') && !cleanStr.endsWith('Z')) {
    const mainPart = cleanStr.split('.')[0];
    cleanStr = `${mainPart}+07:00`;
  }
  const timeMs = new Date(cleanStr).getTime();
  return isNaN(timeMs) ? 0 : timeMs;
}

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  const expectedSecret = process.env.CRON_SECRET || 'prtpp_cron_key_98231';

  const { searchParams } = new URL(req.url);
  const queryKey = searchParams.get('key');

  if (authHeader !== `Bearer ${expectedSecret}` && queryKey !== expectedSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'Database Admin Client Error' }, { status: 500 });
  }

  const sekarangMs = Date.now();
  let totalExpired = 0;
  let debugAllFetched: any[] = [];

  // =========================================================================
  // TUGAS 1: AUTO-EXPIRE PENGAJUAN PENDING YANG MEMANG HARUS GUGUR
  // =========================================================================
  try {
    // Tarik relasi ke katalog_alat untuk mengecek status penggunaan bersama (is_shared / pemakaian_bersama)
    const { data: allReservasi, error: errFetch } = await supabase
      .from('jadwal_reservasi')
      .select(`
        id, 
        user_id, 
        waktu_mulai_rencana, 
        waktu_selesai_rencana, 
        status_reservasi, 
        persetujuan_admin, 
        katalog_alat(nama_alat, bisa_digunakan_bersama)
      `);

    if (errFetch) {
      console.error('Error fetching reservasi for auto-expire:', errFetch);
    }

    if (allReservasi && allReservasi.length > 0) {
      const pendingExpired = allReservasi.filter((item) => {
        const statusLower = (item.status_reservasi || '').toLowerCase();
        const adminLower = (item.persetujuan_admin || '').toLowerCase();

        const isPendingStatus =
          statusLower.includes('menunggu') ||
          statusLower.includes('pending') ||
          adminLower.includes('menunggu');

        if (!isPendingStatus) return false;

        // Cek apakah alat disetting bisa digunakan bersama (shared)
        // Adjust nama properti sesuai kolom DB kamu (misal: bisa_digunakan_bersama, is_shared, dsb)
        const alatData = Array.isArray(item.katalog_alat) ? item.katalog_alat[0] : item.katalog_alat;
        const isBisaBersama = alatData?.bisa_digunakan_bersama === true || alatData?.bisa_digunakan_bersama === 'Ya';

        const waktuMulaiMs = parseToWibTimestamp(item.waktu_mulai_rencana);
        const waktuSelesaiMs = parseToWibTimestamp(item.waktu_selesai_rencana);

        let isPast = false;

        if (isBisaBersama) {
          // JIKA ALAT BISA DIGUNAKAN BERSAMA:
          // Ajuan TIDAK langsung gugur saat waktu_mulai_rencana lewat.
          // Ajuan baru dianggap gugur jika seluruh rentang waktu sesi sudah usai (lewat waktu_selesai_rencana).
          isPast = waktuSelesaiMs > 0 && waktuSelesaiMs < sekarangMs;
        } else {
          // JIKA ALAT EKSKLUSIF (Eksklusif 1 user per slot):
          // Gugur jika sudah melewati waktu mulai tanpa persetujuan.
          isPast = waktuMulaiMs > 0 && waktuMulaiMs < sekarangMs;
        }

        debugAllFetched.push({
          id: item.id,
          status: item.status_reservasi,
          waktu_db: item.waktu_mulai_rencana,
          isBisaBersama,
          isPendingStatus,
          isPast,
          sekarangMs
        });

        return isPendingStatus && isPast;
      });

      if (pendingExpired.length > 0) {
        const expiredIds = pendingExpired.map((p) => p.id);

        const { error: updateErr } = await supabase
          .from('jadwal_reservasi')
          .update({
            status_reservasi: 'Batal',
            persetujuan_admin: 'Ditolak',
            persetujuan_host: 'Ditolak',
            catatan_admin: 'Gugur otomatis oleh sistem karena masa reservasi telah berakhir tanpa persetujuan.'
          })
          .in('id', expiredIds);

        if (updateErr) {
          console.error('Error updating auto-expire:', updateErr);
        } else {
          totalExpired = expiredIds.length;

          revalidatePath('/dashboard');
          revalidatePath('/admin/reservasi');
          revalidatePath('/jadwal');

          for (const item of pendingExpired) {
            try {
              const alatData = Array.isArray(item.katalog_alat) ? item.katalog_alat[0] : item.katalog_alat;
              const namaAlat = alatData?.nama_alat || 'alat';
              
              await kirimNotifikasiUser(
                item.user_id,
                'Pengajuan Reservasi Gugur ⚠️',
                `Ajuan instrumen ${namaAlat} Anda dibatalkan otomatis oleh sistem karena melewati batas waktu tanpa persetujuan admin.`,
                '/dashboard'
              );
            } catch (err) {
              console.error(`Gagal kirim notif expire ke user ${item.user_id}:`, err);
            }
          }
        }
      }
    }
  } catch (errAutoExpire) {
    console.error('Error saat menjalankan auto-expire:', errAutoExpire);
  }

  // =========================================================================
  // TUGAS 2: REMINDERS 15 MENIT SEBELUM WAKTU MULAI (Sama seperti sebelumnya)
  // =========================================================================
  let totalReminderTerkirim = 0;
  const windowAwalMs = sekarangMs - 5 * 60 * 1000;
  const windowAkhirMs = sekarangMs + 18 * 60 * 1000;

  try {
    const { data: jadwalMendatang, error: errReminderFetch } = await supabase
      .from('jadwal_reservasi')
      .select('id, user_id, waktu_mulai_rencana, status_reservasi, persetujuan_admin, notifikasi_terkirim, katalog_alat(nama_alat)')
      .or('notifikasi_terkirim.is.null,notifikasi_terkirim.eq.false');

    if (errReminderFetch) {
      console.error('Error fetching reminders:', errReminderFetch);
    }

    const validReminders = (jadwalMendatang || []).filter((item) => {
      const statusLower = (item.status_reservasi || '').toLowerCase();
      const adminLower = (item.persetujuan_admin || '').toLowerCase();

      const isDisetujui =
        statusLower.includes('setuju') ||
        statusLower.includes('disetujui') ||
        adminLower.includes('setuju') ||
        adminLower.includes('disetujui');

      const itemTimeMs = parseToWibTimestamp(item.waktu_mulai_rencana);
      const isWithinWindow = itemTimeMs >= windowAwalMs && itemTimeMs <= windowAkhirMs;

      return isDisetujui && isWithinWindow;
    });

    if (validReminders.length > 0) {
      for (const item of validReminders) {
        const itemTimeMs = parseToWibTimestamp(item.waktu_mulai_rencana);
        const waktuMulaiFormatted = new Date(itemTimeMs).toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Jakarta'
        });

        const alatData = Array.isArray(item.katalog_alat) ? item.katalog_alat[0] : item.katalog_alat;
        const namaAlat = alatData?.nama_alat || 'peminjaman';

        await kirimNotifikasiUser(
          item.user_id,
          'Siap Gunakan Alat ⏱️ (15 Menit Lagi)',
          `Sesi ${namaAlat} Anda akan dimulai pukul ${waktuMulaiFormatted} WIB. Silakan bersiap di lab.`,
          '/dashboard'
        );

        await supabase
          .from('jadwal_reservasi')
          .update({ notifikasi_terkirim: true })
          .eq('id', item.id);

        totalReminderTerkirim += 1;
      }
    }
  } catch (errReminder) {
    console.error('Error saat menjalankan task reminder:', errReminder);
  }

  return NextResponse.json({
    success: true,
    auto_expired_count: totalExpired,
    total_notifikasi_terkirim: totalReminderTerkirim,
    debug_raw_list: debugAllFetched
  });
}