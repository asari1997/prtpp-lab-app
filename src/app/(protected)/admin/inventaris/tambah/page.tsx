// src/app/(protected)/admin/inventaris/tambah/page.tsx
import { createClient } from '../../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import InventarisForm from '../../../../../components/ui/InventarisForm';

export const metadata = { title: 'Tambah Bahan Habis Pakai - Admin PRTPP' };

export default async function AdminTambahInventarisPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Proteksi Akses Role Admin / Superadmin
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 transition-colors duration-300">
      
      {/* Tombol Kembali dengan Aksen Warna Emerald */}
      <Link 
        href="/admin/inventaris" 
        className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline mb-6 inline-block transition-colors"
      >
        &larr; Kembali ke Manajemen Inventaris
      </Link>

      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
            Tambah Bahan Habis Pakai
          </h1>
          <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Consumable
          </span>
        </div>
        <p className="text-slate-500 dark:text-slate-400 transition-colors">
          Tambahkan stok bahan kimia, reagen, gas, atau consumable kit baru ke dalam fasilitas laboratorium.
        </p>
      </div>

      {/* Form Input dengan Parameter isAdmin = true */}
      <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
        <InventarisForm isAdmin={true} returnUrl="/admin/inventaris" />
      </div>

    </div>
  );
}