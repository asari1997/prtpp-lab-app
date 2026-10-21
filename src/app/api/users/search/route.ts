// src/app/api/users/search/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();
  const type = searchParams.get('type')?.toLowerCase(); // 'eksternal' atau 'internal'

  const supabase = await createClient();

  // 1. Ambil data profil dari database
  let dbQuery = supabase
    .from('profiles')
    .select('id, nama_lengkap, nip, nim_nik, no_hp, tipe_user, status_akun')
    .order('nama_lengkap', { ascending: true });

  // 2. Jika ada query pencarian kata kunci, gunakan filter .or() untuk teks
  if (query !== '') {
    dbQuery = dbQuery.or(`nama_lengkap.ilike.%${query}%,nip.ilike.%${query}%,nim_nik.ilike.%${query}%`);
  } else {
    // Batasi 100 record awal jika kata kunci pencarian kosong
    dbQuery = dbQuery.limit(100);
  }

  const { data, error } = await dbQuery;

  if (error) {
    console.error('Supabase Search Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }

  // 3. Filter Status Akun Aktif & Tipe User di Node.js Server (Aman untuk tipe data ENUM/Boolean)
  let filteredData = (data || []).filter(u => {
    // Memastikan status_akun bernilai aktif (mengabaikan casing)
    const status = String(u.status_akun || '').toLowerCase();
    return status === 'aktif' || status === 'active' || u.status_akun === true;
  });

  // Filter khusus Tipe User (Eksternal vs Internal)
  if (type === 'eksternal') {
    filteredData = filteredData.filter(u => {
      const t = String(u.tipe_user || '').toLowerCase();
      return t.includes('eksternal') || t.includes('mahasiswa');
    });
  } else if (type === 'internal') {
    filteredData = filteredData.filter(u => {
      const t = String(u.tipe_user || '').toLowerCase();
      return !t.includes('eksternal') && !t.includes('mahasiswa');
    });
  }

  // Batasi maksimal 25 record aktif untuk dropdown UI
  return NextResponse.json({ success: true, data: filteredData.slice(0, 25) });
}