// src/app/api/users/search/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';

  const supabase = await createClient();

  let req = supabase
    .from('profiles')
    .select('id, nama_lengkap, nip, nim_nik, no_hp, tipe_user, instansi, asal_kelris')
    .order('nama_lengkap', { ascending: true });

  if (query.trim() !== '') {
    req = req.or(`nama_lengkap.ilike.%${query}%,nip.ilike.%${query}%,nim_nik.ilike.%${query}%`);
  }

  const { data: users, error } = await req.limit(200); // Naikkan limit agar mencakup seluruh pengguna

  if (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data: users || [] });
}