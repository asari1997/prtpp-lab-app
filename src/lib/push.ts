// src/lib/push.ts
import webpush from 'web-push';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';

if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@prtpp.brin.go.id',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

// Helper untuk inisialisasi Client Supabase Admin (Bypass RLS)
function getAdminSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    console.error("🚨 SUPABASE_SERVICE_ROLE_KEY belum disetel di environment variables!");
    return null;
  }

  return createSupabaseAdmin(supabaseUrl, serviceRoleKey);
}

// 1. Kirim Notifikasi ke Spesifik User ID
export async function kirimNotifikasiUser(
  userId: string,
  title: string,
  body: string,
  url: string = '/dashboard'
) {
  const supabase = getAdminSupabase();
  if (!supabase) return;

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', userId);

  if (error || !subs || subs.length === 0) return;

  const payload = JSON.stringify({ title, body, url });

  for (const s of subs) {
    const pushSubscription = {
      endpoint: s.endpoint,
      keys: { p256dh: s.p256dh, auth: s.auth }
    };
    try {
      await webpush.sendNotification(pushSubscription, payload);
    } catch (err: any) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        await supabase.from('push_subscriptions').delete().eq('id', s.id);
      }
    }
  }
}

// 2. Kirim Notifikasi ke Seluruh Admin & Superadmin
export async function kirimNotifikasiAdmin(
  title: string,
  body: string,
  url: string = '/admin'
) {
  const supabase = getAdminSupabase();
  if (!supabase) return;

  // Tarik ID admin/superadmin tanpa terhalang RLS
  const { data: adminProfiles, error: errProfile } = await supabase
    .from('profiles')
    .select('id')
    .in('role', ['admin', 'superadmin']);

  if (errProfile || !adminProfiles || adminProfiles.length === 0) return;

  const adminIds = adminProfiles.map((p) => p.id);

  // Tarik seluruh endpoint push milik para admin
  const { data: subs, error: errSubs } = await supabase
    .from('push_subscriptions')
    .select('*')
    .in('user_id', adminIds);

  if (errSubs || !subs || subs.length === 0) return;

  const payload = JSON.stringify({ title, body, url });

  for (const s of subs) {
    const pushSubscription = {
      endpoint: s.endpoint,
      keys: { p256dh: s.p256dh, auth: s.auth }
    };
    try {
      await webpush.sendNotification(pushSubscription, payload);
    } catch (err: any) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        await supabase.from('push_subscriptions').delete().eq('id', s.id);
      }
    }
  }
}