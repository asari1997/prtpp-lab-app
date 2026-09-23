// src/app/api/verify/lembur/[id]/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, serviceRoleKey);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = getAdminSupabase();

  const { data, error } = await supabase
    .from('pengajuan_lembur')
    .select(`
      *,
      profiles:user_id (nama_lengkap, nip, nim_nik, instansi, asal_kelris, no_hp, tipe_user)
    `)
    .eq('id', id)
    .single();

  if (error || !data) {
    return NextResponse.json({ success: false, message: 'Dokumen tidak ditemukan atau invalid.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, data });
}