// src/app/(protected)/admin/inventaris/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import InventoryActionButtons from '../../dashboard/InventoryActionButtons';
import AmbilBarangButton from './AmbilBarangButton';
import AdminInventarisTable from './AdminInventarisTable';
import TambahBarangMenu from './TambahBarangMenu';

export const dynamic = 'force-dynamic';

export default async function AdminInventarisPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 1. Proteksi Akses Role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user?.id)
    .single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // 2. Tangkap SearchParams & Setup Filter/Pagination
  const searchParams = await props.searchParams;
  const q = searchParams?.q || '';
  const kategoriParam = searchParams?.kategori || '';
  const lokasiParam = searchParams?.lokasi || '';
  const kepemilikanParam = searchParams?.kepemilikan || '';
  const currentPage = Number(searchParams?.page) || 1;
  const ITEMS_PER_PAGE = 10;
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  const kategoriAlatPermanen = [
    'Alat Gelas',
    'Glassware',
    'Peralatan',
    'Micropipette',
    'Instrumen',
    'Perangkat Ekstraksi',
  ];

  // =========================================================================
  // 3. AMBIL DATA AJUAN MASUK (TERMASUK DETAIL HOST & PEMILIK)
  // =========================================================================
  const { data: ajuanMasuk } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      host:host_id(nama_lengkap),
      katalog_inventaris!inner(
        nama_barang,
        satuan,
        kategori,
        lokasi_simpan,
        kategori_kepemilikan,
        pemilik_id,
        profiles:pemilik_id(nama_lengkap)
      )
    `)
    .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
    .eq('persetujuan_pemilik', 'Menunggu')
    .not('katalog_inventaris.kategori', 'in', `(${kategoriAlatPermanen.join(',')})`)
    .order('created_at', { ascending: false });

  // =========================================================================
  // 4. AMBIL DATA SIAP DISERAHKAN
  // =========================================================================
  const { data: siapDiambil } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      katalog_inventaris!inner(nama_barang, satuan, lokasi_simpan, kategori, kategori_kepemilikan)
    `)
    .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
    .eq('status_pengajuan', 'Disetujui')
    .not('katalog_inventaris.kategori', 'in', `(${kategoriAlatPermanen.join(',')})`)
    .order('created_at', { ascending: true });

  // =========================================================================
  // 5. QUERY SELURUH STOK (DENGAN FILTER & PAGINATION)
  // =========================================================================
  let queryStok = supabase
    .from('katalog_inventaris')
    .select(`
      *,
      profiles:pemilik_id(nama_lengkap)
    `, { count: 'exact' })
    .not('kategori', 'in', `(${kategoriAlatPermanen.join(',')})`);

  if (q) {
    queryStok = queryStok.ilike('nama_barang', `%${q}%`);
  }
  if (kategoriParam) {
    queryStok = queryStok.eq('kategori', kategoriParam);
  }
  if (lokasiParam) {
    queryStok = queryStok.eq('lokasi_simpan', lokasiParam);
  }
  if (kepemilikanParam) {
    queryStok = queryStok.eq('kategori_kepemilikan', kepemilikanParam);
  }

  const { data: seluruhStok, count: totalStokCount } = await queryStok
    .order('kategori', { ascending: true })
    .range(offset, offset + ITEMS_PER_PAGE - 1);

  // =========================================================================
  // 6. HITUNG STOK MENIPIS SECARA GLOBAL
  // =========================================================================
  const { data: dataStokMin } = await supabase
    .from('katalog_inventaris')
    .select('stok, stok_minimum')
    .not('kategori', 'in', `(${kategoriAlatPermanen.join(',')})`);

  const stokMenipisGlobal =
    dataStokMin?.filter(
      (item) => Number(item.stok ?? 0) <= Number(item.stok_minimum ?? 5)
    ).length || 0;

  // Ambil Opsi Filter Dropdown Unik
  const { data: optionsData } = await supabase
    .from('katalog_inventaris')
    .select('kategori, lokasi_simpan')
    .not('kategori', 'in', `(${kategoriAlatPermanen.join(',')})`);

  const uniqueKategori = Array.from(
    new Set(optionsData?.map((a) => a.kategori).filter(Boolean))
  ).sort();
  const uniqueLokasi = Array.from(
    new Set(optionsData?.map((a) => a.lokasi_simpan).filter(Boolean))
  ).sort();

  const totalPages = totalStokCount ? Math.ceil(totalStokCount / ITEMS_PER_PAGE) : 1;

  // Helper URL Filter
  const createPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (kategoriParam) params.set('kategori', kategoriParam);
    if (lokasiParam) params.set('lokasi', lokasiParam);
    if (kepemilikanParam) params.set('kepemilikan', kepemilikanParam);
    params.set('page', pageNumber.toString());
    return `/admin/inventaris?${params.toString()}`;
  };

  const hasActiveFilter = Boolean(q || kategoriParam || lokasiParam || kepemilikanParam);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link
        href="/admin"
        className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline mb-6 inline-block transition-colors"
      >
        &larr; Kembali ke Pusat Kendali
      </Link>

      {/* HEADER & EXECUTIVE STATS */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
              Inventaris Bahan Habis Pakai
            </h1>
            <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Consumables
            </span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">
            Kelola persediaan reagen, bahan kimia, gas, dan bahan habis pakai laboratorium.
          </p>
        </div>

        {/* Ringkasan Cepat */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 rounded-2xl shadow-sm">
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Item</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                {totalStokCount || 0}
              </span>
            </div>
            <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1"></div>
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 block">
                Permintaan
              </span>
              <span className="text-sm font-extrabold text-amber-700 dark:text-amber-400">
                {ajuanMasuk?.length || 0}
              </span>
            </div>
            <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1"></div>
            <div className="text-center">
              <span className="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 block">
                Stok Menipis
              </span>
              <span className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                {stokMenipisGlobal || 0}
              </span>
            </div>
          </div>

          <TambahBarangMenu />
        </div>
      </div>

      {/* SEKSI 1: PERMINTAAN PERLU DIPROSES */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-amber-500 rounded-full"></span>
          Menunggu Persetujuan Permintaan Bahan
        </h2>

        {ajuanMasuk && ajuanMasuk.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanMasuk.map((req: any) => {
              const namaPemohon = req.profiles?.nama_lengkap || 'Mahasiswa/Periset';
              const instansiPemohon = req.profiles?.instansi || 'PRTPP BRIN';
              const namaHost = req.host?.nama_lengkap || 'Pengajuan Mandiri';

              const isFasilitasLab =
                req.katalog_inventaris?.kategori_kepemilikan === 'Fasilitas Lab' ||
                !req.katalog_inventaris?.kategori_kepemilikan;

              const namaPemilik = isFasilitasLab
                ? 'Fasilitas Lab'
                : req.katalog_inventaris?.profiles?.nama_lengkap || 'Periset Lab';

              return (
                <div
                  key={req.id}
                  className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-amber-200 dark:border-amber-900/40 shadow-sm relative overflow-hidden transition-colors duration-300"
                >
                  <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors">
                        {req.katalog_inventaris?.nama_barang}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mt-0.5 transition-colors">
                        Permintaan Bahan
                      </p>
                    </div>
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 shrink-0 transition-colors">
                      {req.jumlah_diminta}{' '}
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal transition-colors">
                        {req.katalog_inventaris?.satuan}
                      </span>
                    </span>
                  </div>

                  <div className="space-y-2 mb-5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 dark:text-slate-500 w-20 transition-colors">
                        Pemohon:
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-200 transition-colors">
                        {namaPemohon}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 dark:text-slate-500 w-20 transition-colors">
                        Pembimbing:
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200 transition-colors">
                        {namaHost}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 dark:text-slate-500 w-20 transition-colors">
                        Instansi:
                      </span>
                      <span className="text-slate-600 dark:text-slate-300 transition-colors">
                        {instansiPemohon}
                      </span>
                    </div>
                    {req.tujuan_penggunaan && (
                      <div className="mt-2 p-2 bg-slate-50 dark:bg-slate-950 rounded-xl text-[11px] text-slate-500 dark:text-slate-400 italic border border-slate-100 dark:border-slate-800 transition-colors">
                        "{req.tujuan_penggunaan}"
                      </div>
                    )}
                  </div>

                  {/* ACTION BUTTONS & MODAL */}
                  <InventoryActionButtons
                    id={req.id}
                    peran="pemilik"
                    detail={{
                      namaPemohon,
                      instansiPemohon,
                      namaHost,
                      namaBarang: req.katalog_inventaris?.nama_barang || 'Bahan Lab',
                      jumlahDiminta: req.jumlah_diminta || 0,
                      satuanBarang: req.katalog_inventaris?.satuan || 'Pcs',
                      kategoriKepemilikan: req.katalog_inventaris?.kategori_kepemilikan || 'Fasilitas Lab',
                      namaPemilik,
                      lokasiSimpan: req.katalog_inventaris?.lokasi_simpan || 'Lab Utama',
                      catatanPemohon: req.tujuan_penggunaan || req.catatan || '-',
                    }}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <p className="text-slate-400 dark:text-slate-500 text-sm transition-colors">
              Tidak ada permintaan bahan habis pakai yang menunggu persetujuan.
            </p>
          </div>
        )}
      </section>

      {/* SEKSI 2: BARANG SIAP DISERAHKAN */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-blue-500 rounded-full"></span>
          Bahan Siap Diserahkan Ke Periset
        </h2>

        {siapDiambil && siapDiambil.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {siapDiambil.map((req: any) => (
              <div
                key={req.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-blue-200 dark:border-blue-900/40 shadow-sm relative overflow-hidden transition-colors duration-300"
              >
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg transition-colors">
                    {req.katalog_inventaris?.nama_barang}
                  </h3>
                  <span className="text-sm font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-lg shrink-0 transition-colors">
                    {req.jumlah_diminta} {req.katalog_inventaris?.satuan}
                  </span>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 mb-2 transition-colors">
                  <p>
                    Pemohon:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {req.profiles?.nama_lengkap}
                    </strong>
                  </p>
                  <p>
                    Lokasi Simpan:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {req.katalog_inventaris?.lokasi_simpan || '-'}
                    </strong>
                  </p>
                </div>

                <AmbilBarangButton id={req.id} />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <p className="text-slate-400 dark:text-slate-500 text-sm transition-colors">
              Tidak ada antrean bahan yang siap diserahkan.
            </p>
          </div>
        )}
      </section>

      {/* SEKSI 3: DATA STOK BAHAN HABIS PAKAI & FILTER */}
      <section>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors">
            <span className="w-2 h-7 bg-emerald-600 rounded-full"></span>
            Stok Bahan Habis Pakai
          </h2>
        </div>

        {/* FORM FILTER & PENCARIAN STOK */}
        <form
          method="GET"
          action="/admin/inventaris"
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 mb-6 shadow-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
            {/* Input Pencarian */}
            <div>
              <input
                type="text"
                name="q"
                placeholder="Cari nama bahan / reagen..."
                defaultValue={q}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 dark:text-slate-100"
              />
            </div>

            {/* Filter Kepemilikan */}
            <div>
              <select
                name="kepemilikan"
                defaultValue={kepemilikanParam}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="">Semua Kepemilikan</option>
                <option value="Fasilitas Lab">Fasilitas Lab</option>
                <option value="Pribadi/Proyek">Pribadi/Proyek</option>
              </select>
            </div>

            {/* Filter Kategori */}
            <div>
              <select
                name="kategori"
                defaultValue={kategoriParam}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="">Semua Kategori Bahan</option>
                {uniqueKategori.map((kat) => (
                  <option key={kat as string} value={kat as string}>
                    {kat as string}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Lokasi Simpan */}
            <div>
              <select
                name="lokasi"
                defaultValue={lokasiParam}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="">Semua Lokasi Simpan</option>
                {uniqueLokasi.map((loc) => (
                  <option key={loc as string} value={loc as string}>
                    {loc as string}
                  </option>
                ))}
              </select>
            </div>

            {/* Tombol Filter */}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white py-2 px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Filter
              </button>

              {hasActiveFilter && (
                <Link
                  href="/admin/inventaris"
                  className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 p-2 rounded-xl text-xs font-bold transition-colors"
                  title="Reset Filter"
                >
                  ✖
                </Link>
              )}
            </div>
          </div>
        </form>

        {/* TABEL STOK INVENTARIS */}
        <AdminInventarisTable seluruhStok={seluruhStok || []} />

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="mt-4 px-6 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Menampilkan{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {offset + 1}-
                {Math.min(offset + ITEMS_PER_PAGE, totalStokCount || 0)}
              </strong>{' '}
              dari{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {totalStokCount}
              </strong>{' '}
              item bahan
            </span>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={createPageUrl(currentPage - 1)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  &larr; Prev
                </Link>
              ) : (
                <span className="px-3 py-1.5 border border-transparent text-xs font-bold text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed">
                  &larr; Prev
                </span>
              )}

              <span className="px-3 py-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                {currentPage} / {totalPages}
              </span>

              {currentPage < totalPages ? (
                <Link
                  href={createPageUrl(currentPage + 1)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Next &rarr;
                </Link>
              ) : (
                <span className="px-3 py-1.5 border border-transparent text-xs font-bold text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed">
                  Next &rarr;
                </span>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}