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
    <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
      <div className="text-center mb-8">
        <div className="w-16 h-16 mx-auto bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
          </svg>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Buat Sandi Baru</h1>
        <p className="text-sm text-slate-500 mt-2">
          Silakan masukkan kata sandi baru Anda untuk PRTPP Lab.
        </p>
      </div>

      {isVerifying ? (
        <div className="flex flex-col items-center justify-center py-8">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-bold text-slate-500">Memverifikasi tautan...</p>
        </div>
      ) : message.type === 'error' && message.text.includes('kedaluwarsa') ? (
        // UI BARU: Jika tautan kedaluwarsa, sembunyikan form dan tampilkan tombol kembali
        <div className="text-center py-4 space-y-4">
          <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-200 text-sm font-bold">
            {message.text}
          </div>
          <button 
            onClick={() => router.push('/login')} 
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl transition cursor-pointer"
          >
            Kembali ke Halaman Login
          </button>
        </div>
      ) : (
        // UI LAMA: Jika berhasil diverifikasi, tampilkan form
        <form onSubmit={handleUpdatePassword} className="space-y-5">
          {message.text && (
            <div className={`p-4 rounded-xl text-sm font-bold text-center border ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'
            }`}>
              {message.text}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Kata Sandi Baru</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Minimal 6 karakter" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 focus:bg-white text-sm transition"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Konfirmasi Kata Sandi</label>
            <input 
              type="password" 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Ketik ulang kata sandi" 
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 focus:bg-white text-sm transition"
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading || message.type === 'success'}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition shadow-md mt-6 flex justify-center items-center disabled:opacity-70 cursor-pointer"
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
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-slate-50">
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center w-full max-w-md bg-white rounded-3xl shadow-xl p-10">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-bold text-slate-500">Memuat halaman...</p>
        </div>
      }>
        <UpdatePasswordContent />
      </Suspense>
    </div>
  );
}