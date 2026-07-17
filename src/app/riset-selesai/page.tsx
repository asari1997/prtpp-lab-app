// src/app/riset-selesai/page.tsx
import { createClient } from '../../lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import SuratBebasPDF from '../../components/SuratBebasPDF';

export default async function RisetSelesaiPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Jika tidak ada session, arahkan ke login
  if (!user) redirect('/login');

  /// 1. Ambil data profil beserta host_id
  const { data: profile } = await supabase
    .from('profiles')
    .select('nama_lengkap, nim_nik, instansi, jenjang_eksternal, program_studi, status_akun, host_id')
    .eq('id', user.id)
    .single();

  if (profile?.status_akun !== 'Nonaktif') {
    redirect('/dashboard');
  }

  // 2. Ambil data Host jika ada host_id
  let hostData = null;
  if (profile?.host_id) {
    const { data: host } = await supabase
      .from('profiles')
      .select('nama_lengkap, nip') // Mengambil nama dan NIP dari tabel profiles
      .eq('id', profile.host_id)
      .single();
    hostData = host;
  }

  // 3. Ambil data Bebas Lab
  const { data: bebasLab } = await supabase
    .from('pengajuan_bebas_lab')
    .select('id, nomor_urut, tanggal_selesai, status_pengajuan')
    .eq('user_id', user.id)
    .eq('status_pengajuan', 'Disetujui')
    .single();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 py-20 transition-colors duration-300">
      <div className="max-w-2xl w-full bg-white dark:bg-slate-900 rounded-[40px] p-8 md:p-12 border border-slate-200 dark:border-slate-800 shadow-xl text-center transition-colors duration-300">
        <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-6 transition-colors">
          🎓
        </div>

        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mb-4 transition-colors">Masa Riset Selesai</h1>
        
        <div className="space-y-4 text-slate-600 dark:text-slate-400 mb-10 transition-colors">
          <p className="transition-colors">
            Halo <span className="font-bold text-slate-900 dark:text-slate-200">{profile?.nama_lengkap}</span>, 
            terima kasih atas dedikasi Anda selama melakukan penelitian di PRTPP Lab.
          </p>
          
          {bebasLab ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-6 rounded-3xl transition-colors duration-300">
              <p className="text-emerald-800 dark:text-emerald-400 text-sm font-medium mb-4 transition-colors">
                Dokumen Bebas Laboratorium Anda telah diterbitkan. Silakan unduh untuk keperluan administrasi instansi Anda. Minta tolong kepada host Anda untuk mengajukan DS ke Kepala Lab PRTPP untuk legalisasi.
              </p>
              
              {/* Tombol Unduh PDF */}
              <SuratBebasPDF 
                idPengajuan={bebasLab.id}
                data={{
                  nama: profile?.nama_lengkap || '',
                  nim_nik: profile?.nim_nik || '',
                  instansi: profile?.instansi || '',
                  tanggal_selesai: bebasLab.tanggal_selesai,
                  nomor_surat: bebasLab.nomor_urut ? bebasLab.nomor_urut.toString() : undefined,
                  jenjang_eksternal: profile?.jenjang_eksternal || '',
                  program_studi: profile?.program_studi || '',
                  // Mengirim data host ke komponen PDF
                  nama_host: hostData?.nama_lengkap || '',
                  nip_host: hostData?.nip || '',
                  // Mengirim data kepala lab ke komponen PDF
                  nama_kepala_lab: profile?.nama_kepala_lab || '',
                  nip_kepala_lab: profile?.nip_kepala_lab || '',
                }} 
              />
            </div>
          ) : (
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 p-6 rounded-3xl transition-colors duration-300">
              <p className="text-amber-800 dark:text-amber-400 text-sm transition-colors">
                Status administrasi Anda sedang dalam tahap finalisasi oleh Admin. 
                Silakan cek kembali halaman ini secara berkala untuk mengunduh surat Anda.
              </p>
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-4 transition-colors">
          <Link 
            href="/logout" 
            className="text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
          >
            Keluar dari Sistem
          </Link>
          <p className="text-[10px] text-slate-300 dark:text-slate-600 uppercase tracking-widest font-black transition-colors">
            Pusat Riset Teknologi dan Proses Pangan • BRIN
          </p>
        </div>
      </div>
    </div>
  );
}