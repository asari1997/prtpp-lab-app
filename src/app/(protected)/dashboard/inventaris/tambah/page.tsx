// src/app/(protected)/dashboard/inventaris/tambah/page.tsx
import { createClient } from '../../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import InventarisForm from '../../../../../components/ui/InventarisForm';

export const metadata = { title: 'Tambah Bahan Proyek - Dasbor Peneliti' };

export default async function PenelitiTambahInventarisPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('tipe_user').eq('id', user.id).single();
  const isInternal = profile?.tipe_user?.toLowerCase().includes('internal');

  // Tolak akses jika yang mencoba masuk adalah mahasiswa/peneliti eksternal
  if (!isInternal) {
    redirect('/dashboard');
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link href="/dashboard" className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Dasbor
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Catat Bahan Riset Pribadi/Proyek</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">Data bahan yang Anda input di sini akan tercatat sebagai milik Anda, dan pengajuannya harus melalui persetujuan Anda.</p>
      </div>

      {/* Panggil komponen form dengan isAdmin = false */}
      <InventarisForm isAdmin={false} returnUrl="/dashboard" />
    </div>
  );
}