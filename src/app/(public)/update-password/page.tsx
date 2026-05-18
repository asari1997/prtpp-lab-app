// src/app/(public)/update-password/page.tsx
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '../../../lib/supabase/client';

function UpdatePasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get('code'); 

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true); 
  const [message, setMessage] = useState({ text: '', type: '' });
  
  const [supabase] = useState(() => createClient());

  // ==========================================
  // EFEK DIPERBAIKI: PENUKARAN KODE & CEK SESI TANGGUH
  // ==========================================
  useEffect(() => {
    const verifySession = async () => {
      if (code) {
        // 1. Coba tukar tiketnya. Kita abaikan error-nya di sini karena bisa jadi
        // tiketnya sudah otomatis tertukar oleh sistem keamanan/bot pemindai email.
        await supabase.auth.exchangeCodeForSession(code);
      }

      // 2. Pembuktian Final: Apakah browser ini sudah memiliki sesi yang sah?
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        // Jika benar-benar tidak ada sesi, barulah kita blokir!
        setMessage({ 
          text: 'Tautan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru di halaman login.', 
          type: 'error' 
        });
      }
      
      setIsVerifying(false);
    };

    verifySession();
  }, [code, supabase]);

  const handleUpdatePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage({ text: '', type: '' });

    if (password !== confirmPassword) {
      setMessage({ text: 'Kata sandi tidak cocok. Silakan periksa kembali.', type: 'error' });
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setMessage({ text: 'Kata sandi minimal harus 6 karakter.', type: 'error' });
      setIsLoading(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: password
    });

    if (error) {
      setMessage({ text: 'Gagal memperbarui kata sandi. Silakan coba lagi.', type: 'error' });
      setIsLoading(false);
    } else {
      setMessage({ text: 'Kata sandi berhasil diperbarui! Mengarahkan ke halaman utama...', type: 'success' });
      
      setTimeout(() => {
        router.push('/dashboard');
      }, 2500);
    }
  };

  return (
    <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 p-8 transition-colors duration-300">
      <div className="text-center mb-8">
        <div className="w-16 h-16 mx-auto bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-4 transition-colors">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
          </svg>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Buat Sandi Baru</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors">
          Silakan masukkan kata sandi baru Anda untuk PRTPP Lab.
        </p>
      </div>

      {isVerifying ? (
        <div className="flex flex-col items-center justify-center py-8">
          <div className="w-8 h-8 border-4 border-blue-500 dark:border-blue-400 border-t-transparent dark:border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 transition-colors">Memverifikasi tautan...</p>
        </div>
      ) : message.type === 'error' && message.text.includes('kedaluwarsa') ? (
        /* UI BARU: Jika tautan kedaluwarsa */
        <div className="text-center py-4 space-y-4">
          <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl border border-red-200 dark:border-red-900/30 text-sm font-bold transition-colors">
            {message.text}
          </div>
          <button 
            onClick={() => router.push('/login')} 
            className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3.5 rounded-xl transition-all cursor-pointer"
          >
            Kembali ke Halaman Login
          </button>
        </div>
      ) : (
        /* UI LAMA: Tampilkan Form */
        <form onSubmit={handleUpdatePassword} className="space-y-5">
          {message.text && (
            <div className={`p-4 rounded-xl text-sm font-bold text-center border transition-colors ${
              message.type === 'success' 
                ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30' 
                : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/30'
            }`}>
              {message.text}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Kata Sandi Baru</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Minimal 6 karakter" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all duration-300"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Konfirmasi Kata Sandi</label>
            <input 
              type="password" 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Ketik ulang kata sandi" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all duration-300"
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading || message.type === 'success'}
            className="w-full bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-md mt-6 flex justify-center items-center disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : "Simpan Kata Sandi"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function UpdatePasswordPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-10 border border-slate-100 dark:border-slate-800 transition-colors duration-300">
          <div className="w-8 h-8 border-4 border-blue-500 dark:border-blue-400 border-t-transparent dark:border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 transition-colors">Memuat halaman...</p>
        </div>
      }>
        <UpdatePasswordContent />
      </Suspense>
    </div>
  );
}