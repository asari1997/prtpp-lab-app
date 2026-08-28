// src/app/api/test-push/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';
import { kirimNotifikasiUser } from '../../../lib/push';

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, message: 'User belum login.' }, { status: 401 });
    }

    // Cek apakah ada data subscription di database
    const { data: subs, error: errDb } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', user.id);

    if (errDb) {
      return NextResponse.json({ success: false, message: 'Database Error: ' + errDb.message }, { status: 500 });
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json({ 
        success: false, 
        message: 'Belum ada data pendaftaran perangkat di database. Silakan klik tombol Sinkronkan / Nyalakan Notifikasi ulang.' 
      }, { status: 400 });
    }

    // Kirim notifikasi
    await kirimNotifikasiUser(
      user.id,
      'Uji Coba Notifikasi Berhasil! 🚀',
      'Sistem Web Push Lab PRTPP terhubung sempurna dengan browser Anda.',
      '/dashboard'
    );

    return NextResponse.json({ success: true, message: 'Notifikasi berhasil dikirim!' });
  } catch (err: any) {
    console.error('Test Push Error:', err);
    return NextResponse.json({ success: false, message: err.message || 'Gagal mengirim push.' }, { status: 500 });
  }
}