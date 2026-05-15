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

  // Mengambil semua profil, diurutkan agar yang "Menunggu Verifikasi" tampil paling atas
  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('status_akun', { ascending: false }) // 'Menunggu Verifikasi' akan di atas 'Aktif'
    .order('created_at', { ascending: false });

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <Link href="/admin" className="text-sm font-bold text-blue-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Pusat Admin
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Verifikasi Pengguna</h1>
        <p className="text-slate-500 mt-1">Kelola akses akun periset dan mahasiswa yang terdaftar di sistem.</p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <tr>
              <th className="p-5">Nama & Kontak</th>
              <th className="p-5">Instansi</th>
              <th className="p-5">Tipe & Role</th>
              <th className="p-5">Status</th>
              <th className="p-5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {users?.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/50 transition">
                <td className="p-5">
                  <p className="font-bold text-slate-800">{u.nama_lengkap}</p>
                  <p className="text-xs text-slate-500">{u.no_hp}</p>
                </td>
                <td className="p-5 text-slate-600">{u.instansi}</td>
                <td className="p-5">
                  <p className="font-semibold text-slate-700">{u.tipe_user}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{u.role}</p>
                </td>
                <td className="p-5">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${
                    u.status_akun === 'Aktif' ? 'bg-green-50 text-green-600 border-green-200' : 
                    u.status_akun === 'Menunggu Verifikasi Host' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                    'bg-red-50 text-red-600 border-red-200'
                  }`}>
                    {u.status_akun}
                  </span>
                </td>
                <td className="p-5 flex justify-center">
                  {u.status_akun === 'Menunggu Verifikasi Admin' ? (
                    <VerifyButtons userId={u.id} />
                  ) : (
                    <span className="text-xs font-bold text-slate-400 italic">Terverifikasi</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}