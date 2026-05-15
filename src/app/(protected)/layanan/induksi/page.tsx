// src/app/(protected)/layanan/induksi/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import InduksiInteractive from './InduksiInteractive';

export const metadata = { title: 'Induksi Keselamatan K3 - PRTPP' };

export default async function InduksiPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Cek status induksi terakhir pengguna
  const { data: riwayatTerakhir } = await supabase
    .from('riwayat_induksi')
    .select('skor_tes, status_lulus, waktu_tes')
    .eq('user_id', user.id)
    .order('waktu_tes', { ascending: false })
    .limit(1)
    .single();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 pb-20">
      <InduksiInteractive riwayat={riwayatTerakhir} />
    </div>
  );
}