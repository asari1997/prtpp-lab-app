// src/app/(protected)/admin/users/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import VerifyButtons from './VerifyButtons';
import UserDetailModal from './UserDetailModal';

export const metadata = { title: 'Manajemen Pengguna Admin - PRTPP' };
export const dynamic = 'force-dynamic';

export default async function AdminUsersPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user?.id).single();

  if (profile?.role !== 'admin' && profile?.role !== 'superadmin') {
    redirect('/');
  }

  const isSuperadmin = profile?.role === 'superadmin';

  const searchParams = await props.searchParams;
  const searchQuery = searchParams?.search || '';
  const statusFilter = searchParams?.status || 'semua';
  const currentPage = Number(searchParams?.page) || 1;
  const ITEMS_PER_PAGE = 10;
  
  // ==========================================
  // LANGKAH 1: Query Profil Pengguna
  // ==========================================
  let query = supabase
    .from('profiles')
    .select('*', { count: 'exact' })
    .order('status_akun', { ascending: false }) 
    .order('created_at', { ascending: false });

  if (searchQuery) {
    query = query.ilike('nama_lengkap', `%${searchQuery}%`);
  }

  if (statusFilter !== 'semua') {
    query = query.eq('status_akun', statusFilter);
  }

  const from = (currentPage - 1) * ITEMS_PER_PAGE;
  const to = from + ITEMS_PER_PAGE - 1;
  query = query.range(from, to);

  const { data: usersRaw, count, error } = await query;

  if (error) {
    console.error("🚨 ERROR FETCH USERS:", error.message);
  }

  // ==========================================
  // LANGKAH 2: Mapping Nama Host (Self-Join Manual via JS)
  // ==========================================
  let users = usersRaw || [];
  const hostIds = Array.from(new Set(users.map(u => u.host_id).filter(Boolean)));

  if (hostIds.length > 0) {
    const { data: hostsData } = await supabase
      .from('profiles')
      .select('id, nama_lengkap')
      .in('id', hostIds);

    const hostMap: Record<string, string> = {};
    if (hostsData) {
      hostsData.forEach(h => {
        hostMap[h.id] = h.nama_lengkap;
      });
    }

    users = users.map(u => ({
      ...u,
      nama_host: u.host_id ? hostMap[u.host_id] : null
    }));
  }

  const totalItems = count || 0;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  const getPageUrl = (page: number, newStatus = statusFilter) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (newStatus !== 'semua') params.set('status', newStatus);
    params.set('page', page.toString());
    return `/admin/users?${params.toString()}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 transition-colors duration-300">
      
      <Link href="/admin" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline mb-6 inline-block transition-colors">
        &larr; Kembali ke Pusat Admin
      </Link>

      {/* HEADER PAGE */}
      <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
            Verifikasi & Manajemen Pengguna
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">
            Kelola akses akun periset internal, civitas eksternal, dan mahasiswa terdaftar.
          </p>
          
          {!isSuperadmin && (
            <div className="mt-4 inline-flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50 px-4 py-2 rounded-xl text-amber-700 dark:text-amber-400 text-xs font-bold transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              Akses Verifikasi Akun hanya tersedia untuk Role Superadmin.
            </div>
          )}
        </div>

        {/* PENCARIAN TEKS */}
        <form method="GET" action="/admin/users" className="flex items-center gap-2 w-full lg:w-auto">
          {statusFilter !== 'semua' && <input type="hidden" name="status" value={statusFilter} />}
          <div className="relative flex-1 lg:w-72">
            <input 
              type="text" 
              name="search" 
              placeholder="Cari nama periset..." 
              defaultValue={searchQuery}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-colors font-bold text-slate-700 dark:text-slate-200"
            />
            <svg className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </div>
          
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-colors shrink-0 cursor-pointer">
            Cari
          </button>

          {searchQuery && (
            <Link href={`/admin/users${statusFilter !== 'semua' ? `?status=${statusFilter}` : ''}`} className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900/50 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center shrink-0" title="Reset Pencarian">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
            </Link>
          )}
        </form>
      </div>

      {/* FILTER STATUS AKUN INTERAKTIF */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-xs font-bold text-slate-400 uppercase mr-2">Filter Status:</span>
        {[
          { label: 'Semua Status', value: 'semua' },
          { label: 'Menunggu Admin', value: 'Menunggu Verifikasi Admin' },
          { label: 'Menunggu Host', value: 'Menunggu Verifikasi Host' },
          { label: 'Aktif', value: 'Aktif' },
          { label: 'Nonaktif', value: 'Nonaktif' },
        ].map(filter => (
          <Link
            key={filter.value}
            href={getPageUrl(1, filter.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              statusFilter === filter.value
                ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {/* TABEL PENGGUNA */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition-colors duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">
                <th className="p-5">Nama & Kontak</th>
                <th className="p-5 min-w-[180px]">Instansi</th>
                <th className="p-5">Tipe & Role</th>
                <th className="p-5">Status</th>
                <th className="p-5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm transition-colors">
              {users && users.length > 0 ? (
                users.map((u) => {
                  const isInternal = u.tipe_user?.toLowerCase().includes('internal');
                  const isEksternal = u.tipe_user?.toLowerCase().includes('eksternal') || u.tipe_user?.toLowerCase().includes('mahasiswa');

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-300">
                      
                      {/* Nama & Kontak */}
                      <td className="p-5">
                        <p className="font-bold text-slate-800 dark:text-slate-100 transition-colors">{u.nama_lengkap}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors mt-0.5">{u.no_hp || '-'}</p>
                      </td>
                      
                      {/* Instansi */}
                      <td className="p-5">
                        <p className="font-medium text-slate-700 dark:text-slate-300 transition-colors">{u.instansi || '-'}</p>
                        {isInternal && u.asal_kelris && (
                          <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 transition-colors">
                            Kelris: {u.asal_kelris}
                          </p>
                        )}
                        {isEksternal && u.jenjang_eksternal && (
                          <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 mt-1 transition-colors">
                            Jenjang: {u.jenjang_eksternal}
                          </p>
                        )}
                      </td>
                      
                      {/* Tipe & Role */}
                      <td className="p-5">
                        <p className="font-semibold text-slate-700 dark:text-slate-200 transition-colors">{u.tipe_user || '-'}</p>
                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors">{u.role}</p>
                        
                        {isEksternal && u.nama_host && (
                          <div className="mt-1.5">
                            <p className="text-[10px] font-extrabold text-indigo-500 dark:text-indigo-400 uppercase tracking-wide">Host:</p>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1">{u.nama_host}</p>
                          </div>
                        )}
                      </td>
                      
                      {/* Status Akun */}
                      <td className="p-5">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold border inline-block transition-colors ${
                          u.status_akun === 'Aktif' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/50' : 
                          u.status_akun === 'Menunggu Verifikasi Host' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50' :
                          'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50'
                        }`}>
                          {u.status_akun}
                        </span>
                      </td>
                      
                      {/* Aksi & Modal Detail */}
                      <td className="p-5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <UserDetailModal user={u} />

                          {u.status_akun === 'Menunggu Verifikasi Admin' && (
                            isSuperadmin ? (
                              <VerifyButtons userId={u.id} />
                            ) : (
                              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase italic">
                                Khusus Superadmin
                              </span>
                            )
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500 dark:text-slate-400 italic">
                    Data pengguna tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* PAGINASI */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Menampilkan <strong className="text-slate-800 dark:text-slate-200">{from + 1}-{Math.min(to + 1, totalItems)}</strong> dari <strong className="text-slate-800 dark:text-slate-200">{totalItems}</strong> pengguna
            </span>
            
            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link href={getPageUrl(currentPage - 1)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  &larr; Prev
                </Link>
              ) : (
                <span className="px-3 py-1.5 border border-transparent text-sm font-bold text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed">
                  &larr; Prev
                </span>
              )}

              <span className="px-3 py-1.5 text-sm font-extrabold text-blue-600 dark:text-blue-400">
                {currentPage} / {totalPages}
              </span>

              {currentPage < totalPages ? (
                <Link href={getPageUrl(currentPage + 1)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  Next &rarr;
                </Link>
              ) : (
                <span className="px-3 py-1.5 border border-transparent text-sm font-bold text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed">
                  Next &rarr;
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}