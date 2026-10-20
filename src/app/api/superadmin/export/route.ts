// src/app/api/superadmin/export/route.ts
import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '../../../../lib/supabase/server';
import { createClient } from '@supabase/supabase-js';

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, serviceRoleKey);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const table = searchParams.get('table');

  if (!table) {
    return NextResponse.json({ success: false, message: 'Parameter table diperlukan.' }, { status: 400 });
  }

  // 1. Verifikasi Sesi User
  const supabaseUser = await createServerClient();
  const { data: { user } } = await supabaseUser.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, message: 'Akses ditolak. Sesi habis.' }, { status: 401 });
  }

  // 2. Ambil Profil User untuk Verifikasi Hak Akses
  const { data: profile } = await supabaseUser
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    return NextResponse.json({ success: false, message: 'Profil user tidak ditemukan.' }, { status: 404 });
  }

  const roleVal = String(profile.role || profile.tipe_user || '').toLowerCase();
  const isAdminFlag = Boolean(profile.is_admin || profile.is_superadmin);
  
  const isSuperadmin = 
    isAdminFlag || 
    roleVal.includes('admin') || 
    roleVal.includes('super') || 
    roleVal.includes('pengelola') ||
    profile.email?.endsWith('@brin.go.id');

  if (!isSuperadmin) {
    return NextResponse.json({ 
      success: false, 
      message: 'Akses ditolak. Hanya akun dengan hak akses Superadmin/Pengelola yang dapat mengekspor database.' 
    }, { status: 403 });
  }

  // 3. Ambil Data Menggunakan Admin Client (Bypass RLS)
  const adminSupabase = getAdminSupabase();
  let query = '*';

  switch (table) {
    case 'profiles':
      query = '*, host:profiles!host_id(nama_lengkap)';
      break;
    case 'jadwal_reservasi':
      query = '*, pemohon:profiles!user_id(nama_lengkap, tipe_user, instansi), host:profiles!host_id(nama_lengkap), katalog_alat(nama_alat, lokasi)';
      break;
    case 'logbook_penggunaan':
      query = '*, jadwal_reservasi(*, pemohon:profiles!user_id(nama_lengkap, instansi), katalog_alat(nama_alat, lokasi))';
      break;
    case 'pengajuan_lembur':
    case 'pengajuan_perpanjangan':
    case 'pengajuan_bebas_lab': // <- Disesuaikan ke pengajuan_bebas_lab
      query = '*, pemohon:profiles!user_id(nama_lengkap, tipe_user, instansi), host:profiles!host_id(nama_lengkap)';
      break;
    case 'pengajuan_inventaris':
      query = '*, katalog_inventaris(nama_barang)';
      break;
    case 'laporan_k3':
      query = '*';
      break;
  }

  const { data, error } = await adminSupabase.from(table).select(query);

  if (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }

  let profilesMap: Record<string, any> = {};
  if (['laporan_k3', 'pengajuan_inventaris'].includes(table) && data) {
    const userIds = Array.from(new Set(data.map(d => d.user_id || d.pelapor_id).filter(Boolean)));
    if (userIds.length > 0) {
      const { data: profs } = await adminSupabase.from('profiles').select('id, nama_lengkap, tipe_user, instansi').in('id', userIds);
      if (profs) {
        profilesMap = profs.reduce((acc, curr) => ({ ...acc, [curr.id]: curr }), {});
      }
    }
  }

  return NextResponse.json({ success: true, data, profilesMap });
}