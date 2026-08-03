// src/app/(protected)/admin/katalog/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import Link from 'next/link';
import DeleteAlatButton from './DeleteAlatButton'; 

// Memastikan Next.js selalu merender halaman ini secara dinamis (tidak di-cache)
export const dynamic = 'force-dynamic';

export default async function AdminKatalogPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  // 1. PERBAIKAN: Await searchParams untuk kompatibilitas Next.js terbaru
  const searchParams = await props.searchParams;
  
  const q = searchParams?.q || '';
  const kategoriParam = searchParams?.kategori || '';
  const lokasiParam = searchParams?.lokasi || '';
  
  // 2. SETUP PAGINASI
  const ITEMS_PER_PAGE = 10;
  const currentPage = Number(searchParams?.page) || 1;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  // 3. Ambil data unik untuk opsi dropdown (Kategori & Lokasi)
  const { data: allDataForOptions } = await supabase.from('katalog_alat').select('kategori, lokasi');
  const uniqueKategori = Array.from(new Set(allDataForOptions?.map(a => a.kategori).filter(Boolean))).sort();
  const uniqueLokasi = Array.from(new Set(allDataForOptions?.map(a => a.lokasi).filter(Boolean))).sort();

  // 4. Bangun query utama dengan penghitung total (count: 'exact')
  let query = supabase.from('katalog_alat').select('*', { count: 'exact' });

  if (q) {
    query = query.ilike('nama_alat', `%${q}%`);
  }
  if (kategoriParam) {
    query = query.eq('kategori', kategoriParam);
  }
  if (lokasiParam) {
    query = query.eq('lokasi', lokasiParam);
  }

  // 5. Terapkan paginasi (range) dan ambil data
  const { data: alat, count } = await query
    .order('nama_alat')
    .range(offset, offset + ITEMS_PER_PAGE - 1);

  // 6. Hitung total halaman
  const totalPages = count ? Math.ceil(count / ITEMS_PER_PAGE) : 1;

  // Helper untuk membuat URL paginasi tanpa menghilangkan parameter filter
  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (kategoriParam) params.set('kategori', kategoriParam);
    if (lokasiParam) params.set('lokasi', lokasiParam);
    params.set('page', pageNumber.toString());
    return `/admin/katalog?${params.toString()}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      <Link href="/admin" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Manajemen Katalog</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">Kelola aset instrumen laboratorium ORPPLabGK.</p>
        </div>
        <Link 
          href="/admin/katalog/tambah" 
          className="bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all duration-300 whitespace-nowrap"
        >
          + Tambah Alat Baru
        </Link>
      </div>

      {/* FORM PENCARIAN & FILTER */}
      <form method="GET" action="/admin/katalog" className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 mb-8 flex flex-col lg:flex-row gap-4 items-end shadow-sm transition-colors duration-300">
        
        {/* Kolom Pencarian Nama */}
        <div className="flex-1 w-full">
          <label htmlFor="q" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 transition-colors">Cari Alat</label>
          <div className="relative">
            <input 
              type="text" 
              name="q" 
              id="q"
              defaultValue={q}
              placeholder="Ketik nama instrumen..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-sm transition-colors"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </div>
        </div>

        {/* Dropdown Kategori */}
        <div className="flex-1 w-full">
          <label htmlFor="kategori" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 transition-colors">Filter Kategori</label>
          <select 
            name="kategori" 
            id="kategori" 
            defaultValue={kategoriParam} 
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-sm transition-colors cursor-pointer appearance-none"
          >
            <option value="">Semua Kategori</option>
            {uniqueKategori.map(kat => (
              <option key={kat as string} value={kat as string}>{kat as string}</option>
            ))}
          </select>
        </div>

        {/* Dropdown Lokasi */}
        <div className="flex-1 w-full">
          <label htmlFor="lokasi" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 transition-colors">Filter Lokasi</label>
          <select 
            name="lokasi" 
            id="lokasi" 
            defaultValue={lokasiParam} 
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-sm transition-colors cursor-pointer appearance-none"
          >
            <option value="">Semua Lokasi</option>
            {uniqueLokasi.map(loc => (
              <option key={loc as string} value={loc as string}>{loc as string}</option>
            ))}
          </select>
        </div>

        {/* Tombol Aksi Filter */}
        <div className="w-full lg:w-auto flex gap-2 h-[42px]">
          {/* Memastikan page kembali ke 1 saat memfilter ulang */}
          <input type="hidden" name="page" value="1" /> 
          <button type="submit" className="flex-1 lg:flex-none bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-6 rounded-xl font-bold text-sm transition-colors">
            Terapkan
          </button>
          
          {(q || kategoriParam || lokasiParam) && (
            <Link 
              href="/admin/katalog" 
              className="flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 px-4 rounded-xl font-bold text-sm transition-colors"
              title="Reset Filter"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
            </Link>
          )}
        </div>
      </form>

      {/* TABEL DATA */}
      {alat && alat.length > 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">
                <tr>
                  <th className="p-5">Nama Alat</th>
                  <th className="p-5">Kategori</th>
                  <th className="p-5">Lokasi</th>
                  <th className="p-5">Status</th>
                  <th className="p-5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm transition-colors">
                {alat.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-300">
                    <td className="p-5 font-bold text-slate-800 dark:text-slate-100 transition-colors">{item.nama_alat}</td>
                    <td className="p-5 text-slate-600 dark:text-slate-300 transition-colors">{item.kategori}</td>
                    <td className="p-5 text-slate-600 dark:text-slate-300 transition-colors">{item.lokasi}</td>
                    <td className="p-5">
                      <span className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                        item.status_operasional === 'Tersedia' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-100 dark:border-green-900/50' : 
                        item.status_operasional === 'Perbaikan' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50' :
                        'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/50'
                      }`}>
                        {item.status_operasional}
                      </span>
                    </td>
                    <td className="p-5">
                      <div className="flex items-center justify-center gap-4">
                        <Link href={`/admin/katalog/edit/${item.id}`} className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold text-sm transition-colors">
                          Edit
                        </Link>
                        <DeleteAlatButton id={item.id} nama={item.nama_alat} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* KONTROL PAGINASI */}
          {totalPages > 1 && (
            <div className="bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between transition-colors">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Menampilkan <span className="font-bold text-slate-700 dark:text-slate-300">{offset + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-300">{Math.min(offset + ITEMS_PER_PAGE, count || 0)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-300">{count}</span> instrumen
              </span>
              
              <div className="flex gap-2">
                {currentPage > 1 ? (
                  <Link href={createPageUrl(currentPage - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors">
                    &larr; Prev
                  </Link>
                ) : (
                  <button disabled className="px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs font-bold bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 cursor-not-allowed transition-colors">
                    &larr; Prev
                  </button>
                )}

                <div className="flex items-center px-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                  Hal {currentPage} / {totalPages}
                </div>

                {currentPage < totalPages ? (
                  <Link href={createPageUrl(currentPage + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors">
                    Next &rarr;
                  </Link>
                ) : (
                  <button disabled className="px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs font-bold bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 cursor-not-allowed transition-colors">
                    Next &rarr;
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
          <p className="text-slate-500 dark:text-slate-400 font-medium mb-1 transition-colors">
            {q || kategoriParam || lokasiParam ? 'Tidak ada instrumen yang cocok dengan filter tersebut.' : 'Belum ada alat di dalam katalog.'}
          </p>
          {(q || kategoriParam || lokasiParam) && (
            <Link href="/admin/katalog" className="text-blue-600 dark:text-blue-400 text-sm hover:underline transition-colors font-bold mt-2 inline-block">
              Hapus Semua Filter
            </Link>
          )}
        </div>
      )}
    </div>
  );
}