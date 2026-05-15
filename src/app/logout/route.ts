// src/app/logout/route.ts
import { createClient } from '../../lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  
  // Arahkan kembali ke halaman login atau homepage
  return NextResponse.redirect(new URL('/login', process.env.NEXT_PUBLIC_SITE_URL || 'http://prtpp-lab.netlify.app'));
}