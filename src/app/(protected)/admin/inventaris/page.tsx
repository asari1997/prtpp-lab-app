// src/app/(protected)/admin/inventaris/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import InventoryActionButtons from '../../dashboard/InventoryActionButtons';
import AmbilBarangButton from './AmbilBarangButton'
import AdminInventarisTable from './AdminInventarisTable';

export default async function AdminInventarisPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Proteksi Halaman
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();
  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // 2. Ambil Ajuan Masuk (Fokus pada yang perlu ACC Admin/Pemilik)
  // Admin mengelola semua yang kategori_kepemilikan = 'Fasilitas Lab'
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

  // Ambil data barang yang sudah Disetujui dan menunggu diambil secara fisik
  const { data: siapDiambil } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      katalog_inventaris!inner(nama_barang, satuan, lokasi_simpan, kategori_kepemilikan)
    `)
    .eq('katalog_inventaris.kategori_kepemilikan', 'Fasilitas Lab')
    .eq('status_pengajuan', 'Disetujui') // Filter khusus yang sudah di-ACC
    .order('created_at', { ascending: true });

  // 3. Ambil Seluruh Daftar Stok (Katalog Inventaris)
  const { data: seluruhStok } = await supabase
    .from('katalog_inventaris')
    .select(`
      *,
      profiles:pemilik_id(nama_lengkap)
    `)
    .order('kategori', { ascending: true });

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      
      <Link href="/admin" className="text-sm font-bold text-emerald-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Pusat Kendali
      </Link>
      
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Manajemen Inventaris</h1>
          <p className="text-slate-500">Kelola stok bahan habis pakai dan proses permintaan peneliti.</p>
        </div>
        <Link 
          href="/admin/inventaris/tambah" 
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold shadow-md transition flex items-center gap-2"
        >
          <span>+</span> Tambah Barang Baru
        </Link>
      </div>

      {/* SEKSI 1: PERMINTAAN PERLU DIPROSES */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-amber-500 rounded-full"></span>
          Menunggu Persetujuan Admin
        </h2>

        {ajuanMasuk && ajuanMasuk.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ajuanMasuk.map((req: any) => (
              <div key={req.id} className="bg-white p-5 rounded-3xl border border-amber-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800">{req.katalog_inventaris?.nama_barang}</h3>
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Permintaan Bahan</p>
                  </div>
                  <span className="text-lg font-black text-emerald-600">
                    {req.jumlah_diminta} <span className="text-[10px] text-slate-400 font-normal">{req.katalog_inventaris?.satuan}</span>
                  </span>
                </div>

                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 w-16">Pemohon:</span>
                    <span className="font-bold text-slate-700">{req.profiles?.nama_lengkap}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 w-16">Instansi:</span>
                    <span className="text-slate-600">{req.profiles?.instansi}</span>
                  </div>
                  <div className="mt-2 p-2 bg-slate-50 rounded-xl text-[11px] text-slate-500 italic border border-slate-100">
                    "{req.tujuan_penggunaan}"
                  </div>
                </div>

                <InventoryActionButtons id={req.id} peran="pemilik" />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-200 text-center">
            <p className="text-slate-400 text-sm">Tidak ada permintaan bahan Fasilitas Lab yang menunggu.</p>
          </div>
        )}
      </section>

      {/* SEKSI TAMBAHAN: BARANG SIAP DIAMBIL (DISERAHKAN) */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-blue-500 rounded-full"></span>
          Barang Siap Diserahkan
        </h2>

        {siapDiambil && siapDiambil.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {siapDiambil.map((req: any) => (
              <div key={req.id} className="bg-white p-5 rounded-3xl border border-blue-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-slate-800 text-lg">{req.katalog_inventaris?.nama_barang}</h3>
                  <span className="text-sm font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                    {req.jumlah_diminta} {req.katalog_inventaris?.satuan}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1 mb-2">
                  <p>Pemohon: <strong>{req.profiles?.nama_lengkap}</strong></p>
                  <p>Lokasi Simpan: <strong>{req.katalog_inventaris?.lokasi_simpan || '-'}</strong></p>
                </div>
                
                {/* Tombol Konfirmasi */}
                <AmbilBarangButton id={req.id} />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-6 rounded-3xl border border-slate-100 text-center">
            <p className="text-slate-400 text-sm">Tidak ada barang yang antre untuk diambil.</p>
          </div>
        )}
      </section>

      {/*  2. MONITORING SELURUH STOK */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <span className="w-2 h-7 bg-blue-600 rounded-full"></span>
          Data Inventaris Keseluruhan
        </h2>

        {/* Gunakan Client Component yang baru dibuat */}
        <AdminInventarisTable seluruhStok={seluruhStok || []} />
      </section>
    </div>
  );
}