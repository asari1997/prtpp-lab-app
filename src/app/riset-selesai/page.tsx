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

  // 1. Ambil data profil
  const { data: profile } = await supabase
    .from('profiles')
    .select('nama_lengkap, instansi, jenjang_eksternal, program_studi, status_akun')
    .eq('id', user.id)
    .single();

  // Pastikan hanya yang statusnya Nonaktif yang bisa di sini
  // (Opsional, agar user aktif tidak sengaja masuk ke halaman "perpisahan" ini)
  if (profile?.status_akun !== 'Nonaktif') {
    redirect('/dashboard');
  }

  // 2. Ambil data Bebas Lab yang sudah Disetujui
  const { data: bebasLab } = await supabase
    .from('pengajuan_bebas_lab')
    .select('nomor_urut, tanggal_selesai, status_pengajuan')
    .eq('user_id', user.id)
    .eq('status_pengajuan', 'Disetujui')
    .single();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 py-20">
      <div className="max-w-2xl w-full bg-white rounded-[40px] p-8 md:p-12 border border-slate-200 shadow-xl text-center">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
          🎓
        </div>

        <h1 className="text-3xl font-extrabold text-slate-800 mb-4">Masa Riset Selesai</h1>
        
        <div className="space-y-4 text-slate-600 mb-10">
          <p>
            Halo <span className="font-bold text-slate-900">{profile?.nama_lengkap}</span>, 
            terima kasih atas dedikasi Anda selama melakukan penelitian di PRTPP Lab.
          </p>
          
          {bebasLab ? (
            <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl">
              <p className="text-emerald-800 text-sm font-medium mb-4">
                Dokumen Bebas Laboratorium Anda telah diterbitkan secara resmi. 
                Silakan unduh untuk keperluan administrasi instansi Anda.
              </p>
              {/* Tombol Unduh PDF */}
              <SuratBebasPDF 
                data={{
                  nama: profile?.nama_lengkap || '',
                  instansi: profile?.instansi || '',
                  tanggal_selesai: bebasLab.tanggal_selesai,
                  nomor_surat: bebasLab.nomor_urut ? bebasLab.nomor_urut.toString() : undefined,
                  jenjang_eksternal: profile?.jenjang_eksternal || '',
                  program_studi: profile?.program_studi || '',
                }} 
              />
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl">
              <p className="text-amber-800 text-sm">
                Status administrasi Anda sedang dalam tahap finalisasi oleh Admin. 
                Silakan cek kembali halaman ini secara berkala untuk mengunduh surat Anda.
              </p>
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col gap-4">
          <Link 
            href="/logout" 
            className="text-sm font-bold text-slate-400 hover:text-red-500 transition"
          >
            Keluar dari Sistem
          </Link>
          <p className="text-[10px] text-slate-300 uppercase tracking-widest font-black">
            Pusat Riset Teknologi dan Proses Pangan • BRIN
          </p>
        </div>
      </div>
    </div>
  );
}