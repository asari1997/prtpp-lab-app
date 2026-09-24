// src/app/verify/bebas-lab/[id]/page.tsx
import { createClient } from '../../../../lib/supabase/server';
import { CheckCircle, XCircle } from 'lucide-react';

export const metadata = { title: 'Verifikasi Dokumen - ORPPLabGK' };

// PERBAIKAN: Definisikan interface props rute dinamis Next.js secara eksplisit
interface VerifyPageProps {
  params: Promise<{ id: string }>;
}

export default async function VerifyBebasLabPage({ params }: VerifyPageProps) {
  const supabase = await createClient();
  const { id } = await params;

  // Menarik data pengajuan bebas lab berdasarkan UUID dari URL beserta profil user terkait
  const { data: result, error } = await supabase
    .from('pengajuan_bebas_lab')
    .select('*, profiles!user_id(nama_lengkap, nim_nik, instansi, program_studi)')
    .eq('id', id)
    .single();

  // Skenario 1: Jika ID tidak ditemukan di database Supabase atau terjadi error query
  if (error || !result) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 transition-colors duration-300">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-red-200 dark:border-red-950/40 shadow-xl text-center transition-colors">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 transition-colors">Dokumen Tidak Valid</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors">
            Data referensi surat tidak ditemukan di sistem ORPPLabGK. Dokumen ini mungkin tidak asli, salah tautan, atau telah dibatalkan oleh pihak laboratorium.
          </p>
        </div>
      </div>
    );
  }

  const isValid = result.status_pengajuan === 'Disetujui';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 transition-colors duration-300">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-xl text-center transition-colors">
        
        {isValid ? (
          <>
            {/* Skenario 2: Dokumen Terdaftar dan Berstatus 'Disetujui' */}
            <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
            <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100 transition-colors">Dokumen Asli</h1>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1 rounded-full w-max mx-auto mt-2 transition-colors">
              Terverifikasi Digital
            </p>

            <div className="mt-8 border-t border-slate-100 dark:border-slate-800 pt-6 text-left space-y-4 transition-colors">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Nama Periset</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200 transition-colors">{result.profiles?.nama_lengkap}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">NIM / NIK</span>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors">{result.profiles?.nim_nik || '-'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Instansi Asal</span>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors">{result.profiles?.instansi}</span>
              </div>
              {result.profiles?.program_studi && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Program Studi</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400 transition-colors">{result.profiles?.program_studi}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Nomor Urut Surat</span>
                  <span className="text-sm font-mono font-bold text-slate-800 dark:text-slate-200 transition-colors">#{result.nomor_urut || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Tanggal Bebas Lab</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400 transition-colors">
                    {new Date(result.tanggal_selesai).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Skenario 3: Dokumen Terdaftar tapi Statusnya Belum Disetujui */}
            <svg className="w-16 h-16 text-amber-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 transition-colors">Status Peninjauan</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors">
              Dokumen ini tercatat di dalam sistem, namun statusnya masih dalam tahap pengajuan <span className="font-bold text-amber-600 dark:text-amber-400">"{result.status_pengajuan}"</span> dan belum diterbitkan secara resmi oleh Admin.
            </p>
          </>
        )}

        <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-black transition-colors">
          Laboratorium Pusat Riset Teknologi dan Proses Pangan • BRIN
        </div>
      </div>
    </div>
  );
}