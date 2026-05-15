// src/app/page.tsx
import { createClient } from '../lib/supabase/server';
import AlatList from '../components/layout/AlatList';
import SearchBar from './SearchBar';

export default async function Home({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const supabase = await createClient();
  const searchQuery = searchParams.q || '';
  
  // 1. Ambil SEMUA data alat
  const { data: katalogAlat } = await supabase
    .from('katalog_alat')
    .select('*')
    .order('created_at', { ascending: true });

  const instrumen = katalogAlat ?? [];

  // 2. Ambil MASTER DATA untuk opsi Filter
  const { data: masterData } = await supabase.from('master_data').select('*').eq('is_aktif', true);
  
  const opsiKategori = masterData?.filter(d => d.kategori === 'KATEGORI_ALAT').map(d => d.nilai) || [];
  const opsiLokasi = masterData?.filter(d => d.kategori === 'LOKASI_LAB').map(d => d.nilai) || [];

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="bg-blue-600 text-white py-12 md:py-20 px-4 mb-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight">
            Katalog Alat Non ELSA
          </h1>
          <p className="text-blue-100 md:text-lg mb-8 max-w-2xl mx-auto">
            Cari, cek ketersediaan, dan reservasi instrumen laboratorium secara real-time.
          </p>

          <div className="flex flex-col md:flex-row gap-3 bg-white/10 p-2 rounded-2xl md:rounded-full backdrop-blur-sm border border-white/20">
            <SearchBar />
            
            <div className="relative w-full md:w-48 hidden md:block">
              <input 
                type="date" 
                title="Tanggal Pakai" 
                className="w-full px-4 py-3 border-l border-gray-100 rounded-none text-gray-600 outline-none text-base bg-white"
              />
            </div>
            <div className="relative w-full md:w-36 hidden md:block">
              <input 
                type="time" 
                title="Jam Pakai" 
                className="w-full px-4 py-3 rounded-r-full border-l border-gray-100 text-gray-600 outline-none text-base bg-white"
              />
            </div>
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
          <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-300">
            <span className="text-4xl mb-4 block">🔍</span>
            <p className="text-slate-500 font-bold text-lg">Instrumen belum tersedia</p>
            {searchQuery && (
              <p className="text-slate-400 text-sm mt-1">
                Tidak ada alat yang cocok dengan kata kunci <span className="font-bold text-slate-700">"{searchQuery}"</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}