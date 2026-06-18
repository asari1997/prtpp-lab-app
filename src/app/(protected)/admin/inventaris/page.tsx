// src/app/(protected)/admin/inventaris/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import InventoryActionButtons from '../../dashboard/InventoryActionButtons';
import AmbilBarangButton from './AmbilBarangButton';
import AdminInventarisTable from './AdminInventarisTable';

export default async function AdminInventarisPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Proteksi Halaman
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // 2. Ambil Ajuan Masuk
  const { data: ajuanMasuk } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      katalog_inventaris!inner(nama_barang, satuan, kategori_kepemilikan)
    `)
    .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
    .eq('persetujuan_pemilik', 'Menunggu')
    .order('created_at', { ascending: false });

  // Ambil data barang yang sudah Disetujui
  const { data: siapDiambil } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      katalog_inventaris!inner(nama_barang, satuan, lokasi_simpan, kategori_kepemilikan)
    `)
    .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
    .eq('status_pengajuan', 'Disetujui')
    .order('created_at', { ascending: true });

  // 3. Ambil Seluruh Daftar Stok
  const { data: seluruhStok } = await supabase
    .from('katalog_inventaris')
    .select(`
      *,
      profiles:pemilik_id(nama_lengkap)
    `)
    .order('kategori', { ascending: true });

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      <Link href="/admin" className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Kendali
      </Link>
      
      <div className="flex justify-between items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Manajemen Inventaris</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">Kelola stok bahan habis pakai dan proses permintaan peneliti.</p>
        </div>
        <Link 
          href="/admin/inventaris/tambah" 
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold shadow-md transition flex items-center gap-2 shrink-0"
        >
          <span>+</span> Tambah Barang Baru
        </Link>
      </div>

      {/* SEKSI 1: PERMINTAAN PERLU DIPROSES */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-amber-500 rounded-full"></span>
          Menunggu Persetujuan Admin
        </h2>

        {ajuanMasuk && ajuanMasuk.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanMasuk.map((req: any) => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-amber-200 dark:border-amber-900/40 shadow-sm relative overflow-hidden transition-colors duration-300">
                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{req.katalog_inventaris?.nama_barang}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider mt-0.5 transition-colors">Permintaan Bahan</p>
                  </div>
                  <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 shrink-0 transition-colors">
                    {req.jumlah_diminta} <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal transition-colors">{req.katalog_inventaris?.satuan}</span>
                  </span>
                </div>

                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 dark:text-slate-500 w-16 transition-colors">Pemohon:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200 transition-colors">{req.profiles?.nama_lengkap}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 dark:text-slate-500 w-16 transition-colors">Instansi:</span>
                    <span className="text-slate-600 dark:text-slate-300 transition-colors">{req.profiles?.instansi}</span>
                  </div>
                  <div className="mt-2 p-2 bg-slate-50 dark:bg-slate-950 rounded-xl text-[11px] text-slate-500 dark:text-slate-400 italic border border-slate-100 dark:border-slate-800 transition-colors">
                    "{req.tujuan_penggunaan}"
                  </div>
                </div>

                <InventoryActionButtons id={req.id} peran="pemilik" />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <p className="text-slate-400 dark:text-slate-500 text-sm transition-colors">Tidak ada permintaan bahan Fasilitas Lab yang menunggu.</p>
          </div>
        )}
      </section>

      {/* SEKSI TAMBAHAN: BARANG SIAP DIAMBIL */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-blue-500 rounded-full"></span>
          Barang Siap Diserahkan
        </h2>

        {siapDiambil && siapDiambil.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {siapDiambil.map((req: any) => (
              <div key={req.id} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-blue-200 dark:border-blue-900/40 shadow-sm relative overflow-hidden transition-colors duration-300">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg transition-colors">{req.katalog_inventaris?.nama_barang}</h3>
                  <span className="text-sm font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-lg shrink-0 transition-colors">
                    {req.jumlah_diminta} {req.katalog_inventaris?.satuan}
                  </span>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 mb-2 transition-colors">
                  <p>Pemohon: <strong className="text-slate-700 dark:text-slate-200">{req.profiles?.nama_lengkap}</strong></p>
                  <p>Lokasi Simpan: <strong className="text-slate-700 dark:text-slate-200">{req.katalog_inventaris?.lokasi_simpan || '-'}</strong></p>
                </div>
                
                <AmbilBarangButton id={req.id} />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center transition-colors duration-300">
            <p className="text-slate-400 dark:text-slate-500 text-sm transition-colors">Tidak ada barang yang antre untuk diambil.</p>
          </div>
        )}
      </section>

      {/* 2. MONITORING SELURUH STOK */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2 transition-colors">
          <span className="w-2 h-7 bg-blue-600 rounded-full"></span>
          Data Inventaris Keseluruhan
        </h2>

        <AdminInventarisTable seluruhStok={seluruhStok || []} />
      </section>
    </div>
  );
}