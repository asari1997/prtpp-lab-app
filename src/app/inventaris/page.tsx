// src/app/inventaris/page.tsx
import { createClient } from '../../lib/supabase/server';
import InventarisList from './InventarisList';

export const metadata = {
  title: 'Cek Inventaris - ORPPLabGK',
  description: 'Sistem informasi stok bahan habis pakai dan inventaris laboratorium.',
};

export default async function InventarisPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>; // <-- 1. Ubah tipe menjadi Promise
}) {
  const supabase = await createClient();
  
  // 2. Lakukan await pada searchParams sebelum mengambil nilainya
  const resolvedParams = await searchParams;
  const searchQuery = resolvedParams.q || '';

  // 3. Siapkan Query
  let dbQuery = supabase
    .from('katalog_inventaris')
    .select(`
      *,
      profiles:pemilik_id ( nama_lengkap )
    `)
    .order('nama_barang', { ascending: true });

  // 4. Filter Pencarian Teks (Jika ada parameter 'q' di URL)
  if (searchQuery) {
    dbQuery = dbQuery.or(`nama_barang.ilike.%${searchQuery}%,kategori.ilike.%${searchQuery}%`);
  }

  const { data: inventarisData, error } = await dbQuery;

  if (error) {
    console.error('Gagal memuat inventaris:', error.message);
  }

  const inventaris = inventarisData ?? [];

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="bg-emerald-600 dark:bg-slate-900 text-white py-12 md:py-20 px-4 mb-8 transition-colors duration-300">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
            Cek Inventaris Lab
          </h1>
          <p className="text-emerald-100 dark:text-slate-300 md:text-lg mb-8 max-w-2xl mx-auto transition-colors">
            Pantau stok bahan kimia, alat gelas, dan barang habis pakai lainnya secara real-time.
          </p>

          {/* Kolom Pencarian Cepat */}
          <div className="max-w-md mx-auto">
            <form action="/inventaris" method="GET" className="relative">
              <input 
                type="text" 
                name="q"
                defaultValue={searchQuery}
                placeholder="Cari bahan (misal: Etanol, Beaker...)" 
                className="w-full pl-12 pr-4 py-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 rounded-full border-0 focus:ring-4 focus:ring-emerald-300 dark:focus:ring-emerald-600 outline-none shadow-lg text-base bg-white dark:bg-slate-800 transition-colors duration-300"
              />
              <button type="submit" className="absolute left-4 top-3.5 text-slate-400 dark:text-slate-500 transition-colors duration-300">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Tampilan Grid Inventaris via Client Component */}
      <InventarisList initialData={inventaris} searchQuery={searchQuery} />
    </div>
  );
}