// src/app/(protected)/reservasi/[id]/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import ReservasiForm from './ReservasiForm';
import Link from 'next/link';

// Perbaikan Next.js 15: params sekarang adalah Promise
export default async function ReservasiPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  
  // 1. Pastikan params di-await (ditunggu) sebelum ID-nya diekstrak
  const resolvedParams = await params;
  const alatId = resolvedParams.id;

  // 2. Tarik data dari Supabase
  const { data: alat, error } = await supabase
    .from('katalog_alat')
    .select('*')
    .eq('id', alatId)
    .single();

  // 3. Tangani Error dengan Tampilan UI (Bukan layar hitam 404)
  if (error || !alat) {
    return (
      <div className="max-w-2xl mx-auto mt-20 p-8 bg-white rounded-3xl border border-red-100 shadow-sm text-center">
        <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <h1 className="text-2xl font-extrabold text-slate-800 mb-2">Gagal Memuat Instrumen</h1>
        <p className="text-slate-500 mb-6">
          Sistem tidak dapat menemukan alat ini. <br/>
          <span className="text-xs text-red-400 font-mono mt-2 block">{error?.message || 'ID tidak valid'}</span>
        </p>
        <Link href="/" className="inline-block bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-6 rounded-xl transition">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  // 4. Jika berhasil, tampilkan Halaman Reservasi
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link href="/" className="text-sm font-bold text-blue-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Katalog
      </Link>
      
      <div className="mb-2">
        <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">
          {alat.kategori} • {alat.lokasi}
        </span>
      </div>
      <h1 className="text-3xl font-extrabold text-slate-800 mb-2">{alat.nama_alat}</h1>
      <p className="text-slate-500 leading-relaxed mb-6">
        {alat.spesifikasi?.desc || 'Tidak ada deskripsi spesifik.'}
      </p>

      {/* Komponen Form Client */}
      <ReservasiForm alatId={alat.id} />
    </div>
  );
}