// src/lib/push.ts
import webpush from 'web-push';
import { createClient } from './supabase/server';

if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@prtpp.brin.go.id',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

export async function kirimNotifikasiUser(
  userId: string,
  title: string,
  body: string,
  url: string = '/dashboard'
) {
  const supabase = await createClient();
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', userId);

  if (!subs || subs.length === 0) return;

  const payload = JSON.stringify({ title, body, url });

  for (const s of subs) {
    const pushSubscription = {
      endpoint: s.endpoint,
      keys: {
        p256dh: s.p256dh,
        auth: s.auth
      }
    };
    try {
      await webpush.sendNotification(pushSubscription, payload);
    } catch (err: any) {
      // Hapus subscription jika sudah kadaluwarsa / dihapus user dari browser
      if (err.statusCode === 410 || err.statusCode === 404) {
        await supabase.from('push_subscriptions').delete().eq('id', s.id);
      }
    }
  }
}