// src/app/api/push/subscribe/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, message: 'User belum login.' }, { status: 401 });
    }

    const body = await req.json();
    const { endpoint, keys } = body;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return NextResponse.json({ 
        success: false, 
        message: 'Format subscription browser tidak lengkap: ' + JSON.stringify(body) 
      }, { status: 400 });
    }

    // Upsert ke Supabase
    const { error: dbError } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: user.id,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth
      },
      { onConflict: 'user_id,endpoint' }
    );

    if (dbError) {
      console.error('Supabase Error:', dbError);
      return NextResponse.json({ success: false, message: 'DB Error: ' + dbError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Subscription tersimpan di database!' });
  } catch (err: any) {
    console.error('API Error:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}