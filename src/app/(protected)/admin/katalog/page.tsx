// src/app/(protected)/admin/katalog/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import DeleteAlatButton from './DeleteAlatButton'; 
import QrCodeAlatModal from './QrCodeAlatModal'; // 👈 Import Komponen Modal QR Code

export const dynamic = 'force-dynamic';

export default async function AdminKatalogPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  // 1. Guarding Role Admin / Superadmin
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // 2. Tangkap SearchParams
  const searchParams = await props.searchParams;
  
  const q = searchParams?.q || '';
  const kategoriParam = searchParams?.kategori || '';
  const lokasiParam = searchParams?.lokasi || '';
  const statusParam = searchParams?.status || '';
  const modeParam = searchParams?.mode || '';
  
  // 3. Setup Paginasi
  const ITEMS_PER_PAGE = 10;
  const currentPage = Number(searchParams?.page) || 1;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  // 4. Ambil Opsi Dropdown & Stat Global
  const { data: allDataForOptions } = await supabase
    .from('katalog_alat')
    .select('kategori, lokasi, status_operasional');

  const uniqueKategori = Array.from(new Set(allDataForOptions?.map(a => a.kategori).filter(Boolean))).sort();
  const uniqueLokasi = Array.from(new Set(allDataForOptions?.map(a => a.lokasi).filter(Boolean))).sort();

  // Hitung Stat Ringkasan Katalog
  const totalInstrument = allDataForOptions?.length || 0;
  const totalTersedia = allDataForOptions?.filter(a => a.status_operasional === 'Tersedia').length || 0;
  const totalMaintenance = allDataForOptions?.filter(a => a.status_operasional === 'Perbaikan' || a.status_operasional === 'Maintenance').length || 0;

  // 5. Build Query Utama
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
  if (statusParam) {
    query = query.eq('status_operasional', statusParam);
  }
  if (modeParam === 'shared') {
    query = query.eq('bisa_digunakan_bersama', true);
  } else if (modeParam === 'eksklusif') {
    query = query.or('bisa_digunakan_bersama.is.null,bisa_digunakan_bersama.eq.false');
  }

  // 6. Eksekusi Query dengan Paginasi
  const { data: alat, count } = await query
    .order('nama_alat', { ascending: true })
    .range(offset, offset + ITEMS_PER_PAGE - 1);

  const totalPages = count ? Math.ceil(count / ITEMS_PER_PAGE) : 1;

  // Helper Pembuat URL Paginasi
  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (kategoriParam) params.set('kategori', kategoriParam);
    if (lokasiParam) params.set('lokasi', lokasiParam);
    if (statusParam) params.set('status', statusParam);
    if (modeParam) params.set('mode', modeParam);
    params.set('page', pageNumber.toString());
    return `/admin/katalog?${params.toString()}`;
  };

  const hasActiveFilter = Boolean(q || kategoriParam || lokasiParam || statusParam || modeParam);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      <Link href="/admin" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Admin
      </Link>

      {/* HEADER & RINGKASAN ASET */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
            Manajemen Katalog
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">
            Kelola data dan status operasional aset instrumen laboratorium.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Badge Statistik Cepat */}
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 rounded-2xl shadow-sm">
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Alat</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{totalInstrument}</span>
            </div>
            <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1"></div>
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block">Tersedia</span>
              <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">{totalTersedia}</span>
            </div>
            <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1"></div>
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 block">Perbaikan</span>
              <span className="text-sm font-extrabold text-amber-700 dark:text-amber-400">{totalMaintenance}</span>
            </div>
          </div>

          <Link 
            href="/admin/katalog/tambah" 
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-5 py-2.5 rounded-2xl font-bold text-sm shadow-md transition-all duration-300 whitespace-nowrap flex items-center gap-2"
          >
            <span>+</span> Tambah Alat Baru
          </Link>
        </div>
      </div>

      {/* FORM PENCARIAN & FILTER MULTI-KRITERIA */}
      <form method="GET" action="/admin/katalog" className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 mb-8 shadow-sm transition-colors duration-300">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          
          {/* Pencarian Nama Alat */}
          <div className="lg:col-span-1">
            <label htmlFor="q" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">
              Cari Instrumen
            </label>
            <div className="relative">
              <input 
                type="text" 
                name="q" 
                id="q"
                defaultValue={q}
                placeholder="Nama instrumen..." 
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              />
              <svg className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
          </div>

          {/* Filter Kategori */}
          <div>
            <label htmlFor="kategori" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">
              Kategori
            </label>
            <select 
              name="kategori" 
              id="kategori" 
              defaultValue={kategoriParam} 
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <option value="">Semua Kategori</option>
              {uniqueKategori.map(kat => (
                <option key={kat as string} value={kat as string}>{kat as string}</option>
              ))}
            </select>
          </div>

          {/* Filter Lokasi */}
          <div>
            <label htmlFor="lokasi" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">
              Lokasi Lab
            </label>
            <select 
              name="lokasi" 
              id="lokasi" 
              defaultValue={lokasiParam} 
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <option value="">Semua Lokasi</option>
              {uniqueLokasi.map(loc => (
                <option key={loc as string} value={loc as string}>{loc as string}</option>
              ))}
            </select>
          </div>

          {/* Filter Status Operasional */}
          <div>
            <label htmlFor="status" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">
              Status Operasional
            </label>
            <select 
              name="status" 
              id="status" 
              defaultValue={statusParam} 
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <option value="">Semua Status</option>
              <option value="Tersedia">Tersedia</option>
              <option value="Perbaikan">Perbaikan / Maintenance</option>
              <option value="Rusak">Rusak / Non-Aktif</option>
            </select>
          </div>

          {/* Filter Mode Penggunaan */}
          <div>
            <label htmlFor="mode" className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 transition-colors">
              Akses Penggunaan
            </label>
            <select 
              name="mode" 
              id="mode" 
              defaultValue={modeParam} 
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <option value="">Semua Mode</option>
              <option value="shared">👥 Multi-User (Shared)</option>
              <option value="eksklusif">🔒 Eksklusif (1 Sesi)</option>
            </select>
          </div>

        </div>

        {/* Tombol Eksekusi Filter */}
        <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <input type="hidden" name="page" value="1" /> 
          
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-2 rounded-xl font-bold text-xs transition-colors">
            Cari & Filter
          </button>
          
          {hasActiveFilter && (
            <Link 
              href="/admin/katalog" 
              className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 px-3 py-2 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1"
              title="Reset Filter"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
              <span>Reset</span>
            </Link>
          )}
        </div>
      </form>

      {/* TABEL DATA INSTRUMEN */}
      {alat && alat.length > 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">
                <tr>
                  <th className="p-5">Nama Alat & Aturan</th>
                  <th className="p-5">Kategori</th>
                  <th className="p-5">Lokasi</th>
                  <th className="p-5">Penggunaan</th>
                  <th className="p-5">Status</th>
                  <th className="p-5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm transition-colors">
                {alat.map((item) => {
                  const isShared = item.bisa_digunakan_bersama === true;
                  const isWajibAcc = item.wajib_acc_admin === true;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-300">
                      
                      {/* Nama Alat & Badges Aturan */}
                      <td className="p-5">
                        <p className="font-bold text-slate-800 dark:text-slate-100 transition-colors">
                          {item.nama_alat}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {isWajibAcc && (
                            <span className="bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900/40">
                              🛡️ ACC Admin
                            </span>
                          )}
                          {item.merk && (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                              {item.merk}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Kategori */}
                      <td className="p-5 text-slate-600 dark:text-slate-300 font-medium transition-colors">
                        {item.kategori || '-'}
                      </td>

                      {/* Lokasi */}
                      <td className="p-5 text-slate-600 dark:text-slate-300 font-medium transition-colors">
                        {item.lokasi || '-'}
                      </td>

                      {/* Mode Penggunaan */}
                      <td className="p-5">
                        {isShared ? (
                          <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px] font-extrabold px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            👥 Multi-User
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-extrabold px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            🔒 Eksklusif
                          </span>
                        )}
                      </td>

                      {/* Status Operasional */}
                      <td className="p-5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition-colors inline-block ${
                          item.status_operasional === 'Tersedia' 
                            ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50' 
                            : item.status_operasional === 'Perbaikan' || item.status_operasional === 'Maintenance'
                            ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' 
                            : 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50'
                        }`}>
                          {item.status_operasional || 'Tersedia'}
                        </span>
                      </td>

                      {/* Tombol Aksi */}
                      <td className="p-5">
                        <div className="flex items-center justify-center gap-2">
                          {/* 👈 MODAL QR CODE ALAT */}
                          <QrCodeAlatModal 
                            id={item.id} 
                            namaAlat={item.nama_alat} 
                            kategori={item.kategori} 
                            lokasi={item.lokasi} 
                            statusOperasional={item.status_operasional}
                          />

                          <Link 
                            href={`/admin/katalog/edit/${item.id}`} 
                            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg font-bold text-xs transition-colors"
                          >
                            Edit
                          </Link>
                          
                          <DeleteAlatButton id={item.id} nama={item.nama_alat} />
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* KONTROL PAGINASI */}
          {totalPages > 1 && (
            <div className="bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between transition-colors">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Menampilkan <span className="font-bold text-slate-700 dark:text-slate-300">{offset + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-300">{Math.min(offset + ITEMS_PER_PAGE, count || 0)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-300">{count}</span> instrumen
              </span>
              
              <div className="flex gap-2 items-center">
                {currentPage > 1 ? (
                  <Link href={createPageUrl(currentPage - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors">
                    &larr; Prev
                  </Link>
                ) : (
                  <button disabled className="px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 text-xs font-bold bg-slate-50 dark:bg-slate-950 text-slate-400 dark:text-slate-600 cursor-not-allowed transition-colors">
                    &larr; Prev
                  </button>
                )}

                <span className="px-2 text-xs font-extrabold text-blue-600 dark:text-blue-400">
                  {currentPage} / {totalPages}
                </span>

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
            {hasActiveFilter ? 'Tidak ada instrumen yang cocok dengan kombinasi filter tersebut.' : 'Belum ada alat di dalam katalog.'}
          </p>
          {hasActiveFilter && (
            <Link href="/admin/katalog" className="text-blue-600 dark:text-blue-400 text-xs hover:underline transition-colors font-bold mt-2 inline-block">
              Hapus Semua Filter
            </Link>
          )}
        </div>
      )}
    </div>
  );
}