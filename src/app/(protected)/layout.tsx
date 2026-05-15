// src/app/(protected)/layout.tsx
import { createClient } from '../../lib/supabase/server';
import { redirect } from 'next/navigation';
import AnnouncementBanner from '../../components/AnnouncementBanner';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Ambil status dan tipe akun pengguna
  const { data: profile } = await supabase
    .from('profiles')
    .select('status_akun, tipe_user')
    .eq('id', user.id)
    .single();

  // JIKA AKUN NONAKTIF (Telah Bebas Lab atau Di-banned Admin)
  if (profile?.status_akun === 'Nonaktif') {
    redirect('/riset-selesai'); 
  }

  // ==========================================
  // GERBANG 1: PROTEKSI ADMINISTRASI
  // Mencegat status "Menunggu Verifikasi Host", "Menunggu Verifikasi Admin", atau "Ditolak"
  // ==========================================
  const statusAkun = profile?.status_akun || '';
  const isPending = statusAkun.includes('Menunggu');
  const isDitolak = statusAkun === 'Ditolak';

  if (isPending || isDitolak) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">        
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
            <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 ${isDitolak ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
              {isDitolak ? (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              ) : (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              )}
            </div>
            
            <h2 className="text-2xl font-black text-slate-800 mb-2">
              {isDitolak ? 'Pendaftaran Ditolak' : 'Akun Sedang Diverifikasi'}
            </h2>
            
            <p className="text-slate-500 text-sm leading-relaxed mb-6">
              Status saat ini: <span className={`font-bold ${isDitolak ? 'text-red-600' : 'text-amber-600'}`}>{statusAkun}</span>.
              <br className="mb-2" />
              {isDitolak 
                ? 'Mohon maaf, pendaftaran Anda tidak dapat disetujui. Silakan hubungi admin untuk informasi lebih lanjut.' 
                : profile?.tipe_user === 'Eksternal' 
                  ? 'Mohon tunggu hingga Host (Periset BRIN) dan Admin Laboratorium menyetujui pendaftaran Anda.'
                  : 'Mohon tunggu hingga Admin Laboratorium menyetujui pendaftaran Anda.'
              }
            </p>
            
            <a href="/logout" className="inline-block w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition">
              Keluar Sesi
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // KUERI PENGUMUMAN (JIKA AKUN SUDAH AKTIF)
  // ==========================================
  const { data: pengumuman } = await supabase
    .from('pengumuman_global')
    .select('*')
    .eq('id', 1)
    .single();

  return (
    <>
      {pengumuman?.is_aktif && (
        <AnnouncementBanner pesan={pengumuman.pesan} />
      )}

      {/* Navbar dan seluruh halaman di dalam (protected) baru akan dirender di sini */}
      {children}
    </>
  );
}