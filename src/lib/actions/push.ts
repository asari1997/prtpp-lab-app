// src/lib/actions/push.ts
'use server';

import { createClient } from '../supabase/server';

export async function savePushSubscription(subscriptionJSON: any) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, message: 'Harus login terlebih dahulu.' };
    }

    const { endpoint, keys } = subscriptionJSON;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return { success: false, message: 'Format payload subscription tidak valid.' };
    }

    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: user.id,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth
      },
      { onConflict: 'user_id,endpoint' }
    );

    if (error) {
      return { success: false, message: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message || 'Gagal menyimpan subscription.' };
  }
}