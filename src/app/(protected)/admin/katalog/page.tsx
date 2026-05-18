// src/app/(protected)/admin/katalog/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import Link from 'next/link';
import DeleteAlatButton from './DeleteAlatButton'; 

export default async function AdminKatalogPage() {
  const supabase = await createClient();
  const { data: alat } = await supabase.from('katalog_alat').select('*').order('nama_alat');

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      {/* LETAKKAN DI SINI: Tepat di bawah div max-w-7xl */}
      <Link href="/admin" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Manajemen Katalog</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">Kelola aset instrumen laboratorium PRTPP Lab.</p>
        </div>
        <Link 
          href="/admin/katalog/tambah" 
          className="bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all duration-300"
        >
          + Tambah Alat Baru
        </Link>
      </div>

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
                        
                        {/* Panggil komponen DeleteAlatButton di sini */}
                        <DeleteAlatButton id={item.id} nama={item.nama_alat} />
                        
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">
          <p className="text-slate-500 dark:text-slate-400 font-medium mb-4 transition-colors">Belum ada alat di dalam katalog.</p>
        </div>
      )}
    </div>
  );
}