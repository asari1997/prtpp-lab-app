// src/app/(protected)/admin/users/UserDetailModal.tsx
'use client';

import { useState } from 'react';

interface UserDetailModalProps {
  user: any;
}

export default function UserDetailModal({ user }: UserDetailModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  const formatTgl = (isoDate: string) => {
    if (!isoDate) return '-';
    return new Date(isoDate).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const cleanPhone = (phone: string) => {
    if (!phone) return '';
    const cleaned = phone.replace(/[^0-9]/g, '');
    return cleaned.startsWith('0') ? '62' + cleaned.slice(1) : cleaned;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
      >
        Detail
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-6 text-left">
            
            {/* Header Modal */}
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-extrabold text-lg flex items-center justify-center border border-blue-100 dark:border-blue-900/50">
                  {user.nama_lengkap ? user.nama_lengkap.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 leading-snug">
                    {user.nama_lengkap}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{user.instansi || 'Instansi belum diisi'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xl cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Badan Modal / Detail */}
            <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
              
              {/* Status Akun & Tipe */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Status Akun</span>
                  <span className={`px-2.5 py-0.5 rounded-md font-extrabold text-[10px] border inline-block ${
                    user.status_akun === 'Aktif' 
                      ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-emerald-200' 
                      : user.status_akun?.includes('Menunggu') 
                      ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200'
                      : 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 border-rose-200'
                  }`}>
                    {user.status_akun}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Tipe & Hak Akses</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    {user.tipe_user || '-'} <span className="text-slate-400 font-normal">({user.role})</span>
                  </p>
                </div>
              </div>

              {/* Rincian Kontak & Identitas */}
              <div className="space-y-2.5 bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-slate-400 font-medium">Nomor Telepon / WA:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{user.no_hp || '-'}</strong>
                </div>

                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-slate-400 font-medium">NIP / NIM / ID Pengenal:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{user.nim_nik || user.nip || '-'}</strong>
                </div>

                {user.asal_kelris && (
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-slate-400 font-medium">Kelompok Riset (Kelris):</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{user.asal_kelris}</strong>
                  </div>
                )}

                {user.jenjang_eksternal && (
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-slate-400 font-medium">Jenjang Studi Eksternal:</span>
                    <strong className="text-blue-600 dark:text-blue-400">{user.jenjang_eksternal}</strong>
                  </div>
                )}

                {user.nama_host && (
                  <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-slate-400 font-medium">Host Pembimbing PRTPP:</span>
                    <strong className="text-indigo-600 dark:text-indigo-400">{user.nama_host}</strong>
                  </div>
                )}

                <div className="flex justify-between pt-1">
                  <span className="text-slate-400 font-medium">Tanggal Terdaftar:</span>
                  <span className="text-slate-600 dark:text-slate-400 font-semibold">{formatTgl(user.created_at)}</span>
                </div>
              </div>

            </div>

            {/* Footer Modal */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
              {user.no_hp ? (
                <a
                  href={`https://wa.me/${cleanPhone(user.no_hp)}?text=Halo%20${encodeURIComponent(user.nama_lengkap)},%20terkait%20akun%20pendaftaran%20Anda%20di%20Sistem%20Lab%20PRTPP...`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  💬 Hubungi via WA
                </a>
              ) : (
                <div></div>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-slate-800 text-white hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}