// src/app/(protected)/admin/katalog/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import Link from 'next/link';
import DeleteAlatButton from './DeleteAlatButton'; // 1. Impor komponen di sini

export default async function AdminKatalogPage() {
  const supabase = await createClient();
  const { data: alat } = await supabase.from('katalog_alat').select('*').order('nama_alat');

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      
      {/* LETAKKAN DI SINI: Tepat di bawah div max-w-7xl */}
      <Link href="/admin" className="text-sm font-bold text-blue-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Manajemen Katalog</h1>
          <p className="text-slate-500 mt-1">Kelola aset instrumen laboratorium PRTPP Lab.</p>
        </div>
        <Link 
          href="/admin/katalog/tambah" 
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md transition"
        >
          + Tambah Alat Baru
        </Link>
      </div>

      {alat && alat.length > 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="p-5">Nama Alat</th>
                <th className="p-5">Kategori</th>
                <th className="p-5">Lokasi</th>
                <th className="p-5">Status</th>
                <th className="p-5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {alat.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition">
                  <td className="p-5 font-bold text-slate-800">{item.nama_alat}</td>
                  <td className="p-5 text-slate-600">{item.kategori}</td>
                  <td className="p-5 text-slate-600">{item.lokasi}</td>
                  <td className="p-5">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold border ${
                      item.status_operasional === 'Tersedia' ? 'bg-green-50 text-green-600 border-green-100' : 
                      item.status_operasional === 'Perbaikan' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                      'bg-red-50 text-red-600 border-red-100'
                    }`}>
                      {item.status_operasional}
                    </span>
                  </td>
                  <td className="p-5">
                    <div className="flex items-center justify-center gap-4">
                      <Link href={`/admin/katalog/edit/${item.id}`} className="text-blue-600 hover:text-blue-700 font-bold text-sm">
                        Edit
                      </Link>
                      
                      {/* 2. Panggil komponen DeleteAlatButton di sini */}
                      <DeleteAlatButton id={item.id} nama={item.nama_alat} />
                      
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
          <p className="text-slate-500 font-medium mb-4">Belum ada alat di dalam katalog.</p>
        </div>
      )}
    </div>
  );
}