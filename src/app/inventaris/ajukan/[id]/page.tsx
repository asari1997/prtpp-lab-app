// src/app/inventaris/ajukan/[id]/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { submitPengajuan } from '../../../../lib/actions/inventaris';

// Tambahkan Promise pada tipe params
export default async function AjukanInventarisPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  // 1. Await params terlebih dahulu
  const { id } = await params;
  
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/inventaris');
  }

  // 2. Gunakan id yang sudah di-await dalam query
  // Tambahkan .select('*') sederhana dulu untuk memastikan data keluar
  const { data: barang, error } = await supabase
    .from('katalog_inventaris')
    .select(`
      *,
      profiles:pemilik_id ( nama_lengkap )
    `)
    .eq('id', id) // Gunakan variabel id di sini
    .maybeSingle(); // Menggunakan maybeSingle lebih aman daripada .single()

  // Debugging: Munculkan di terminal jika ada error
  if (error) {
    console.error("🚨 Error Query Inventaris:", error.message);
  }

  if (!barang) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Barang tidak ditemukan atau ID salah.</p>
        <p className="text-xs text-slate-400 mt-2">ID: {id}</p>
        <Link href="/inventaris" className="text-blue-600 underline text-sm mt-4 inline-block">Kembali</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/inventaris" className="text-sm font-bold text-emerald-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Katalog
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-800 mb-2">Formulir Permintaan Bahan</h1>
        <p className="text-slate-500 text-sm mb-6 pb-6 border-b border-slate-100">
          Isi detail permintaan Anda. Ajuan akan diteruskan ke pemilik bahan atau admin laboratorium.
        </p>

        {/* Info Barang */}
        <div className="bg-slate-50 p-4 rounded-2xl mb-6 flex items-start gap-4 border border-slate-100">
          {barang.gambar ? (
            <img src={barang.gambar} alt="Foto" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-slate-200 flex items-center justify-center text-2xl">📦</div>
          )}
          <div>
            <h3 className="font-bold text-slate-800">{barang.nama_barang}</h3>
            <p className="text-xs text-slate-500 mt-1">
              Stok Tersedia: <span className="font-bold text-emerald-600">{barang.stok} {barang.satuan}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Kepemilikan: {barang.kategori_kepemilikan === 'Fasilitas Lab' ? 'Laboratorium PRTPP' : barang.profiles?.nama_lengkap}
            </p>
          </div>
        </div>

        {/* Formulir */}
        <form action={submitPengajuan} className="space-y-5">
          <input type="hidden" name="inventaris_id" value={barang.id} />

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Jumlah yang Diminta ({barang.satuan})</label>
            <input 
              type="number" 
              name="jumlah_diminta"
              step="0.01" 
              max={barang.stok}
              min="0.01"
              required 
              placeholder={`Maksimal: ${barang.stok}`} 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Tujuan Penggunaan (Judul Riset / Proyek)</label>
            <textarea 
              name="tujuan_penggunaan" 
              rows={3}
              required
              placeholder="Jelaskan secara singkat untuk apa bahan ini digunakan..." 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white resize-none"
            ></textarea>
          </div>

          <button 
            type="submit" 
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition shadow-md hover:shadow-emerald-200 active:scale-95"
          >
            Kirim Pengajuan
          </button>
        </form>
      </div>
    </div>
  );
}