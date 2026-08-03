// src/app/(public)/login/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '../../../lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // --- STATE BARU UNTUK FITUR RESEND EMAIL KONFIRMASI ---
  const [butuhKonfirmasi, setButuhKonfirmasi] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  // --- STATE BARU UNTUK LUPA PASSWORD ---
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState({ text: '', type: '' });

  const supabase = createClient();

  // ==========================================
  // FUNGSI LOGIN UTAMA
  // ==========================================
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setButuhKonfirmasi(false);
    setResendStatus('');

    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (!error) {
      router.refresh();
      router.push('/dashboard');
    } else {
      if (error.message.includes('Invalid login credentials')) {
        setErrorMessage('Email atau kata sandi tidak valid.');
      } else if (error.message.includes('Email not confirmed')) {
        // TANGKAP ERROR EMAIL BELUM DIKONFIRMASI
        setButuhKonfirmasi(true);
        setErrorMessage('Login ditolak: Email Anda belum dikonfirmasi.');
      } else {
        setErrorMessage(error.message);
      }
      setIsLoading(false);
    }
  };

  // ==========================================
  // FUNGSI KIRIM ULANG EMAIL KONFIRMASI
  // ==========================================
  const handleResendEmail = async () => {
    setIsResending(true);
    setResendStatus('');
    
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });

    setIsResending(false);

    if (error) {
      setResendStatus(`Gagal mengirim: ${error.message}`);
    } else {
      setResendStatus('✅ Tautan konfirmasi baru berhasil dikirim! Silakan cek Inbox atau folder Spam Anda.');
    }
  };

  // ==========================================
  // FUNGSI RESET PASSWORD
  // ==========================================
  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsForgotLoading(true);
    setForgotMessage({ text: '', type: '' });

    const { data: emailExists, error: rpcError } = await supabase.rpc('check_email_exists', {
      check_email: forgotEmail
    });

    if (rpcError || !emailExists) {
      setForgotMessage({ 
        text: 'Alamat email tidak ditemukan. Pastikan Anda sudah terdaftar.', 
        type: 'error' 
      });
      setIsForgotLoading(false);
      return; 
    }

    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/update-password`, 
    });

    if (error) {
      setForgotMessage({ text: error.message, type: 'error' });
    } else {
      setForgotMessage({ 
        text: 'Tautan pemulihan kata sandi telah dikirim! Silakan periksa kotak masuk atau folder spam Anda.', 
        type: 'success' 
      });
      setForgotEmail(''); 
    }
    
    setIsForgotLoading(false);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 relative transition-colors duration-300">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 p-8 transition-colors duration-300">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Selamat Datang</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors">
            Masuk ke sistem informasi ORPPLabGK
          </p>
        </div>

        {/* Form Login */}
        <form onSubmit={handleLogin} className="space-y-5">
          
          {/* Pesan Error Login */}
          {errorMessage && (
            <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm font-bold rounded-xl border border-red-100 dark:border-red-900/50 text-center animate-in fade-in zoom-in duration-300 transition-colors">
              {errorMessage}
            </div>
          )}
          
          {/* Input Email */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Email</label>
            <div className="relative">
              <input 
                type="email" 
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Masukkan email Anda" 
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors duration-300 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm"
              />
              <svg className="w-5 h-5 text-slate-400 dark:text-slate-500 absolute left-3 top-3.5 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"></path>
              </svg>
            </div>
          </div>

          {/* Input Password */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 transition-colors">Kata Sandi</label>
              <button 
                type="button" 
                onClick={() => {
                  setIsForgotModalOpen(true);
                  setForgotMessage({ text: '', type: '' });
                }}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors cursor-pointer"
              >
                Lupa sandi?
              </button>
            </div>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••" 
                className="w-full pl-10 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors duration-300 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm"
              />
              <svg className="w-5 h-5 text-slate-400 dark:text-slate-500 absolute left-3 top-3.5 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
              </svg>
              
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-70 flex justify-center items-center"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : "Masuk"}
          </button>
        </form>

        {/* ================================================================= */}
        {/* UI TOMBOL KIRIM ULANG EMAIL (Muncul Jika Butuh Konfirmasi) */}
        {/* ================================================================= */}
        {butuhKonfirmasi && (
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 animate-in fade-in slide-in-from-bottom-2">
            <p className="text-[13px] font-medium text-slate-600 dark:text-slate-400 mb-3 text-center">
              Tautan aktivasi yang lama mungkin sudah kedaluwarsa.
            </p>
            <button 
              onClick={handleResendEmail}
              disabled={isResending}
              className="w-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 font-bold py-3 rounded-xl transition-colors border border-amber-200 dark:border-amber-800/50 flex items-center justify-center gap-2 text-sm"
            >
              {isResending ? (
                <span className="animate-pulse">Mengirim...</span>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                  Kirim Ulang Email Konfirmasi
                </>
              )}
            </button>
            
            {resendStatus && (
              <p className={`mt-3 text-xs font-bold text-center ${resendStatus.includes('Gagal') ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {resendStatus}
              </p>
            )}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400 transition-colors">
          Belum memiliki akun?{' '}
          <Link href="/register" className="font-bold text-blue-600 dark:text-blue-400 hover:underline transition-colors">
            Daftar Sekarang
          </Link>
        </div>
      </div>

      {/* ========================================== */}
      {/* MODAL LUPA PASSWORD */}
      {/* ========================================== */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm p-4 transition-colors">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 max-w-sm w-full animate-in fade-in zoom-in duration-200 border border-slate-100 dark:border-slate-800">
            
            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Lupa Kata Sandi?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed transition-colors">
              Masukkan alamat email yang terdaftar. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi Anda.
            </p>

            {forgotMessage.text && (
              <div className={`p-3 mb-5 text-sm font-bold rounded-xl border transition-colors ${
                forgotMessage.type === 'success' 
                  ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' 
                  : 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50'
              }`}>
                {forgotMessage.text}
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <input 
                  type="email" 
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  placeholder="email@instansi.ac.id" 
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300"
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button 
                  type="button" 
                  onClick={() => setIsForgotModalOpen(false)}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={isForgotLoading || forgotEmail === ''}
                  className="flex-1 bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-70 flex justify-center items-center"
                >
                  {isForgotLoading ? 'Mengirim...' : 'Kirim Tautan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}