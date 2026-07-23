// src/app/(protected)/superadmin/UserAccessControls.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../../lib/supabase/client';

export default function UserAccessControls({ 
  userId, 
  currentRole, 
  currentStatus, 
  isSelf 
}: { 
  userId: string, 
  currentRole: string, 
  currentStatus: string, 
  isSelf: boolean 
}) {
  const router = useRouter();
  const supabase = createClient();
  
  const [role, setRole] = useState(currentRole || 'user');
  const [status, setStatus] = useState(currentStatus || 'Menunggu Verifikasi Admin');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pendingChange, setPendingChange] = useState<{field: 'role' | 'status_akun', value: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleDropdownChange = (field: 'role' | 'status_akun', value: string) => {
    if (isSelf && field === 'role') {
      alert('Anda tidak dapat mengubah role Anda sendiri.');
      return;
    }
    setPendingChange({ field, value });
    setPassword('');
    setError('');
    setIsModalOpen(true);
  };

  const handleConfirm = async () => {
    if (password !== 'apresiasiTUNTUTAN') {
      setError('Password otorisasi salah!');
      return;
    }

    if (!pendingChange) return;

    setIsLoading(true);
    setError('');

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ [pendingChange.field]: pendingChange.value })
      .eq('id', userId);

    if (updateError) {
      setError(updateError.message);
      setIsLoading(false);
      return;
    }

    if (pendingChange.field === 'role') setRole(pendingChange.value);
    if (pendingChange.field === 'status_akun') setStatus(pendingChange.value);

    setIsModalOpen(false);
    setIsLoading(false);
    setPendingChange(null);
    router.refresh();
  };

  const cancelChange = () => {
    setIsModalOpen(false);
    setPendingChange(null);
    setPassword('');
    setError('');
  };

  // Kelas umum untuk memastikan warna font option selalu jelas di light/dark mode
  const optionClasses = "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium";

  return (
    <div className="flex flex-col xl:flex-row gap-2 w-full">
      
      {/* Dropdown Status Akun */}
      <select 
        value={status}
        onChange={(e) => handleDropdownChange('status_akun', e.target.value)}
        className={`w-full px-3 py-2 text-xs font-bold rounded-lg border outline-none cursor-pointer transition-colors ${
          status === 'Aktif' ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900/50' :
          status === 'Nonaktif' ? 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' :
          status === 'Ditolak' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-900/50' :
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-900/50'
        }`}
      >
        <option value="Aktif" className={optionClasses}>Aktif</option>
        <option value="Nonaktif" className={optionClasses}>Nonaktif</option>
        <option value="Ditolak" className={optionClasses}>Ditolak</option>
        <option value="Menunggu Verifikasi Admin" className={optionClasses}>Menunggu Admin</option>
        <option value="Menunggu Verifikasi Host" className={optionClasses}>Menunggu Host</option>
      </select>

      {/* Dropdown Role Akses */}
      <select
        value={role}
        onChange={(e) => handleDropdownChange('role', e.target.value)}
        disabled={isSelf}
        className={`w-full px-3 py-2 text-xs font-bold rounded-lg border outline-none cursor-pointer transition-colors ${
          isSelf 
            ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800' 
            : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800'
        } border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300`}
      >
        <option value="user" className={optionClasses}>User</option>
        <option value="admin" className={optionClasses}>Admin</option>
        <option value="superadmin" className={optionClasses}>Superadmin</option>
      </select>

      {/* Modal / Popup Konfirmasi Password */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 w-full max-w-sm animate-in fade-in zoom-in duration-200">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Otorisasi Superadmin</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Masukkan password khusus untuk mengubah <strong className="text-slate-700 dark:text-slate-300">{pendingChange?.field === 'role' ? 'hak akses' : 'status akun'}</strong> pengguna ini.
            </p>
            
            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 p-2.5 rounded-lg mb-3 border border-red-100 dark:border-red-900/50">
                {error}
              </p>
            )}

            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password..."
              className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-sm mb-5 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              autoFocus
            />

            <div className="flex gap-2">
              <button 
                onClick={cancelChange} 
                disabled={isLoading} 
                className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleConfirm} 
                disabled={isLoading || !password} 
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Memproses...' : 'Ubah Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}