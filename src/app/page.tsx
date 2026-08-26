// src/app/page.tsx
import { createClient } from '../lib/supabase/server';
import AlatList from '../components/layout/AlatList';
import SearchBar from './SearchBar';

export default async function Home(props: {
  searchParams: Promise<{ q?: string }>;
}) {
  const supabase = await createClient();
  const searchParams = await props.searchParams;
  const searchQuery = searchParams?.q || '';
  
  // 1. Ambil SEMUA data alat (termasuk kolom is_tanpa_booking)
  const { data: katalogAlat } = await supabase
    .from('katalog_alat')
    .select('*')
    .order('created_at', { ascending: true });

  const instrumen = katalogAlat ?? [];

  // 2. Ambil MASTER DATA untuk opsi Filter
  const { data: masterData } = await supabase
    .from('master_data')
    .select('*')
    .eq('is_aktif', true);
  
  const opsiKategori = masterData?.filter(d => d.kategori === 'KATEGORI_ALAT').map(d => d.nilai) || [];
  const opsiLokasi = masterData?.filter(d => d.kategori === 'LOKASI_LAB').map(d => d.nilai) || [];

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="bg-blue-600 dark:bg-slate-900 text-white py-12 md:py-20 px-4 mb-8 transition-colors duration-300">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
            Katalog Alat Non ELSA
          </h1>
          <p className="text-blue-100 dark:text-slate-300 md:text-lg mb-8 max-w-2xl mx-auto transition-colors">
            Cari, cek ketersediaan, dan reservasi instrumen laboratorium secara real-time.
          </p>

          {/* SearchBar */}
          <div className="max-w-2xl mx-auto bg-white/10 dark:bg-slate-800/50 p-2 rounded-2xl md:rounded-full backdrop-blur-sm border border-white/20 dark:border-slate-700/50 transition-colors duration-300">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Menampilkan Daftar Alat ke Client Component */}
      {instrumen.length > 0 ? (
        <AlatList 
          initialData={instrumen} 
          opsiKategori={opsiKategori} 
          opsiLokasi={opsiLokasi} 
        />
      ) : (
        <div className="max-w-7xl mx-auto px-4 mt-12">
          <div className="py-20 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
            <span className="text-4xl mb-4 block">🔍</span>
            <p className="text-slate-500 dark:text-slate-400 font-bold text-lg">Instrumen belum tersedia</p>
            {searchQuery && (
              <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">
                Tidak ada alat yang cocok dengan kata kunci <span className="font-bold text-slate-700 dark:text-slate-300">"{searchQuery}"</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}