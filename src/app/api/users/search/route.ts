// src/app/api/users/search/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server'; // SESUAIKAN PATH INI

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';

  const supabase = await createClient();

  const { data: users, error } = await supabase
    .from('profiles')
    .select('id, nama_lengkap, nip, nim_nik, no_hp, tipe_user, instansi')
    .or(`nama_lengkap.ilike.%${query}%,nip.ilike.%${query}%,nim_nik.ilike.%${query}%`)
    .limit(50); // Tambahkan limit agar lebih banyak data yang termuat saat awal

  if (error) {
    console.error('Database Error:', error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data: users });
}