// src/app/(protected)/admin/inventaris/tambah/page.tsx
import { createClient } from '../../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import InventarisForm from '../../../../../components/ui/InventarisForm';

export const metadata = { title: 'Tambah Inventaris - Admin PRTPP' };

export default async function AdminTambahInventarisPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Link href="/admin/inventaris" className="text-sm font-bold text-blue-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Manajemen Inventaris
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Tambah Inventaris Lab</h1>
        <p className="text-slate-500 mt-1">Tambahkan bahan habis pakai baru ke dalam fasilitas laboratorium atau catat milik proyek tertentu.</p>
      </div>

      {/* Panggil komponen form dengan isAdmin = true */}
      <InventarisForm isAdmin={true} returnUrl="/admin/inventaris" />
    </div>
  );
}