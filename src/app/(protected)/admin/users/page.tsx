// src/app/(protected)/admin/users/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import VerifyButtons from './VerifyButtons';

export default async function AdminUsersPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  // Cek apakah user saat ini adalah superadmin
  const isSuperadmin = profile?.role === 'superadmin';

  // Mengambil semua profil, diurutkan agar yang "Menunggu Verifikasi" tampil paling atas
  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('status_akun', { ascending: false }) // 'Menunggu Verifikasi' akan di atas 'Aktif'
    .order('created_at', { ascending: false });

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link href="/admin" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Verifikasi Pengguna</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">Kelola akses akun periset dan mahasiswa yang terdaftar di sistem.</p>
        
        {/* Peringatan visual jika yang login adalah admin biasa */}
        {!isSuperadmin && (
          <div className="mt-4 inline-flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50 px-4 py-2 rounded-xl text-amber-700 dark:text-amber-400 text-xs font-bold transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            Akses Verifikasi Akun hanya tersedia untuk Role Superadmin.
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">
                <th className="p-5">Nama & Kontak</th>
                <th className="p-5">Instansi</th>
                <th className="p-5">Tipe & Role</th>
                <th className="p-5">Status</th>
                <th className="p-5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm transition-colors">
              {users?.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-300">
                  <td className="p-5">
                    <p className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{u.nama_lengkap}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">{u.no_hp}</p>
                  </td>
                  <td className="p-5 text-slate-600 dark:text-slate-300 transition-colors">{u.instansi}</td>
                  <td className="p-5">
                    <p className="font-semibold text-slate-700 dark:text-slate-200 transition-colors">{u.tipe_user}</p>
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors">{u.role}</p>
                  </td>
                  <td className="p-5">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                      u.status_akun === 'Aktif' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50' : 
                      u.status_akun === 'Menunggu Verifikasi Host' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' :
                      'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50'
                    }`}>
                      {u.status_akun}
                    </span>
                  </td>
                  <td className="p-5 text-center">
                    <div className="flex justify-center">
                      {/* LOGIKA PERUBAHAN: Hanya render VerifyButtons jika isSuperadmin == true */}
                      {u.status_akun === 'Menunggu Verifikasi Admin' ? (
                        isSuperadmin ? (
                          <VerifyButtons userId={u.id} />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase italic transition-colors">
                            Menunggu Superadmin
                          </span>
                        )
                      ) : (
                        <span className="text-xs font-bold text-slate-400 dark:text-slate-500 italic transition-colors">Terverifikasi</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}