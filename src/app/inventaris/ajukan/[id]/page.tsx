// src/app/inventaris/ajukan/[id]/page.tsx

import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import FormAjukanClient from './FormAjukanClient';

export default async function AjukanInventarisPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params;

  // Validasi format UUID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    return (
      <div className="text-center py-20 transition-colors duration-300">
        <p className="text-rose-500 dark:text-rose-400 font-bold transition-colors">Format ID tidak valid.</p>
        <Link href="/inventaris" className="text-blue-600 dark:text-blue-400 underline text-sm mt-4 inline-block transition-colors">Kembali ke Katalog</Link>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/inventaris');
  }

  const { data: barang, error } = await supabase
    .from('katalog_inventaris')
    .select(`
      *,
      profiles:pemilik_id ( nama_lengkap )
    `)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error("🚨 Error Query Inventaris:", error.message);
  }

  if (!barang) {
    return (
      <div className="text-center py-20 transition-colors duration-300">
        <p className="text-slate-500 dark:text-slate-400 transition-colors">Barang tidak ditemukan atau ID salah.</p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 transition-colors">ID: {id}</p>
        <Link href="/inventaris" className="text-blue-600 dark:text-blue-400 underline text-sm mt-4 inline-block transition-colors">Kembali</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link href="/inventaris" className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Katalog
      </Link>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Formulir Permintaan Bahan</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 pb-6 border-b border-slate-100 dark:border-slate-800 transition-colors">
          Isi detail permintaan Anda. Ajuan akan diteruskan ke pemilik bahan atau admin laboratorium.
        </p>

        {/* Info Barang */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl mb-6 flex items-start gap-4 border border-slate-100 dark:border-slate-700/50 transition-colors">
          {barang.gambar ? (
            <img src={barang.gambar} alt="Foto" className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-2xl border border-slate-200 dark:border-slate-700 transition-colors">📦</div>
          )}
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{barang.nama_barang}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 transition-colors">
              Stok Tersedia: <span className="font-bold text-emerald-600 dark:text-emerald-400">{barang.stok} {barang.satuan}</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 transition-colors">
              Kepemilikan: {barang.kategori_kepemilikan === 'Fasilitas Lab' ? 'Laboratorium Proses Pangan Gunungkidul' : barang.profiles?.nama_lengkap}
            </p>
          </div>
        </div>

        {/* FORM CLIENT COMPONENT */}
        <FormAjukanClient barang={barang} />
      </div>
    </div>
  );
}