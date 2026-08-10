// src/app/(public)/register/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation'; 
import { createClient } from '../../../lib/supabase/client';
import { registerAction } from '../../../lib/actions/auth'; 

export default function RegisterPage() {
  const router = useRouter(); 
  const [tipeUser, setTipeUser] = useState<'Internal' | 'Eksternal'>('Eksternal');
  const [isLoading, setIsLoading] = useState(false);
  
  const [popup, setPopup] = useState({ show: false, type: 'success', message: '' }); 
  
  const [researchers, setResearchers] = useState<any[]>([]);
  
  const [opsiKelris, setOpsiKelris] = useState<string[]>([]);
  const [opsiJenjang, setOpsiJenjang] = useState<string[]>([]);
  const [opsiInstansi, setOpsiInstansi] = useState<string[]>([]);

  // STATE BARU: Untuk melacak apakah user memilih "Lainnya" di Kelris
  const [isKelrisLainnya, setIsKelrisLainnya] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    const fetchData = async () => {
      // 1. Ambil Periset Internal (Calon Host)
      const { data: resData } = await supabase
        .from('profiles')
        .select('id, nama_lengkap, asal_kelris')
        .eq('tipe_user', 'Internal')
        .eq('status_akun', 'Aktif')
        .order('nama_lengkap', { ascending: true });

      if (resData) setResearchers(resData);

      // 2. Ambil Master Data
      const { data: masterData } = await supabase
        .from('master_data')
        .select('kategori, nilai')
        .eq('is_aktif', true)
        .order('nilai', { ascending: true });

      if (masterData) {
        setOpsiKelris(masterData.filter(d => d.kategori === 'KELOMPOK_RISET').map(d => d.nilai));
        setOpsiJenjang(masterData.filter(d => d.kategori === 'JENJANG_EKSTERNAL').map(d => d.nilai));
        setOpsiInstansi(masterData.filter(d => d.kategori === 'INSTANSI').map(d => d.nilai));
      }
    };

    fetchData();
  }, [supabase]);

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formElement = e.currentTarget; 
    const formData = new FormData(formElement);
    
    // LOGIKA BARU: Jika memilih "Lainnya", timpa asal_kelris dengan usulan_kelris
    if (tipeUser === 'Internal') {
      const kelrisDropdown = formData.get('kelris_dropdown');
      if (kelrisDropdown === 'LAINNYA') {
        formData.set('asal_kelris', formData.get('usulan_kelris') as string);
        formData.set('butuh_verifikasi', 'true'); // <-- FLAG PENANDA
      } else {
        formData.set('asal_kelris', kelrisDropdown as string);
        formData.set('butuh_verifikasi', 'false'); // <-- FLAG PENANDA
      }
    }
    
    const result = await registerAction(formData);

    if (result) {
      if (result.success) {
        setPopup({ show: true, type: 'success', message: result.message });
        
        formElement.reset(); 
        
        setTimeout(() => {
          router.push('/login');
        }, 2500);
        
      } else {
        setPopup({ show: true, type: 'error', message: result.message });
        setIsLoading(false);
      }
    } else {
      setPopup({ show: true, type: 'error', message: 'Terjadi kesalahan sistem.' });
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 py-10 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 p-8 md:p-10 transition-colors duration-300">
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 transition-colors">Pendaftaran Akun</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors">Pilih tipe pengguna dan lengkapi data diri Anda</p>
        </div>

        {/* Toggle Tipe Pengguna */}
        <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl mb-8 transition-colors">
          <button
            type="button"
            onClick={() => { setTipeUser('Eksternal'); setPopup({ ...popup, show: false }); setIsKelrisLainnya(false); }}
            className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-300 ${
              tipeUser === 'Eksternal' 
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            Non-BRIN (Eksternal)
          </button>
          <button
            type="button"
            onClick={() => { setTipeUser('Internal'); setPopup({ ...popup, show: false }); }}
            className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-300 ${
              tipeUser === 'Internal' 
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            Periset BRIN (Internal)
          </button>
        </div>

        <form onSubmit={handleRegister} className="space-y-5">
          <input type="hidden" name="tipe_user" value={tipeUser} />

          {/* Kolom Umum */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Nama Lengkap</label>
              <input type="text" name="nama_lengkap" required placeholder="Nama sesuai KTP/KTM" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Email</label>
              <input type="email" name="email" required placeholder="Gunakan email aktif" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">No. WhatsApp</label>
              <input type="tel" name="no_hp" required placeholder="0812xxxxxx" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Kata Sandi</label>
              <input type="password" name="password" required placeholder="Minimal 6 karakter" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
            </div>
          </div>

          {/* Kolom Khusus Internal BRIN */}
          {tipeUser === 'Internal' && (
            <div className="p-5 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/50 rounded-2xl space-y-4 transition-colors duration-300">
              <h3 className="text-sm font-extrabold text-blue-800 dark:text-blue-400 uppercase tracking-wider transition-colors">Detail Periset</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">NIP</label>
                  <input type="text" name="nip" required={tipeUser === 'Internal'} placeholder="1980xxxxxx" className="w-full px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Asal Kelompok Riset</label>
                  {/* Dropdown Kelris */}
                  <select 
                    name="kelris_dropdown" 
                    required={tipeUser === 'Internal'} 
                    onChange={(e) => setIsKelrisLainnya(e.target.value === 'LAINNYA')}
                    className="w-full px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors duration-300 cursor-pointer"
                  >
                    <option value="">-- Pilih Kelompok Riset --</option>
                    {opsiKelris.map((val, idx) => (
                      <option key={idx} value={val}>{val}</option>
                    ))}
                    {/* Opsi Tambahan untuk Usulan Baru */}
                    <option value="LAINNYA" className="font-bold text-blue-600">Lainnya (Ajukan Kelris Baru...)</option>
                  </select>

                  {/* Input Teks Usulan Kelris Baru (Muncul jika Lainnya dipilih) */}
                  {isKelrisLainnya && (
                    <div className="mt-3 animate-in fade-in slide-in-from-top-1">
                      <input 
                        type="text" 
                        name="usulan_kelris" 
                        required={isKelrisLainnya} 
                        placeholder="Ketik nama usulan Kelris..." 
                        className="w-full px-4 py-3 rounded-xl border-2 border-blue-300 dark:border-blue-700 focus:ring-2 focus:ring-blue-500 outline-none bg-blue-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm transition-colors duration-300" 
                      />
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-1.5 font-medium leading-tight">
                        *Usulan ini akan ditinjau oleh Superadmin saat proses verifikasi akun.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Kolom Khusus Eksternal (Non-BRIN) */}
          {tipeUser === 'Eksternal' && (
            <div className="p-5 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/50 rounded-2xl space-y-4 transition-colors duration-300">
               <h3 className="text-sm font-extrabold text-amber-800 dark:text-amber-400 uppercase tracking-wider transition-colors">Detail Pemohon & Verifikasi Host</h3>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Instansi / Universitas Asal</label>
                  <input 
                    type="text" 
                    name="instansi" 
                    list="list-instansi"
                    required={tipeUser === 'Eksternal'} 
                    placeholder="Pilih atau ketik instansi baru..." 
                    className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" 
                  />
                  <datalist id="list-instansi">
                    {opsiInstansi.map((val, idx) => <option key={idx} value={val} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Fakultas / Program Studi</label>
                  <input type="text" name="program_studi" required={tipeUser === 'Eksternal'} placeholder="Misal: Teknologi Pangan" className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Jenjang Riset</label>
                  <select name="jenjang" required={tipeUser === 'Eksternal'} className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors duration-300 cursor-pointer">
                    <option value="">Pilih jenjang...</option>
                    {opsiJenjang.map((val, idx) => (
                      <option key={idx} value={val}>{val}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">NIM / NIK</label>
                  <input type="text" name="nim_nik" required={tipeUser === 'Eksternal'} placeholder="Nomor Induk Mahasiswa / KTP" className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm transition-colors duration-300" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Host (Periset BRIN PRTPP)</label>
                  <select name="host_id" required={tipeUser === 'Eksternal'} className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors duration-300 cursor-pointer">
                    <option value="">Pilih periset yang menjadi host Anda...</option>
                    {researchers.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.nama_lengkap} {res.asal_kelris ? `(${res.asal_kelris})` : ''}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-amber-700 dark:text-amber-300/80 mt-2 font-medium transition-colors">
                    Akun Anda harus diverifikasi oleh Host sebelum dapat melakukan reservasi alat.
                  </p>
                </div>
              </div>
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl transition-all shadow-md mt-6 flex justify-center items-center disabled:opacity-70"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : "Daftar Akun"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400 transition-colors">
          Sudah memiliki akun?{' '}
          <Link href="/login" className="font-bold text-blue-600 dark:text-blue-400 hover:underline transition-colors">
            Masuk di sini
          </Link>
        </div>
      </div>

      {/* POPUP MODAL */}
      {popup.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm p-4 transition-colors">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center animate-in fade-in zoom-in duration-300 border border-slate-100 dark:border-slate-800 transition-colors">
            
            {/* Ikon Dinamis */}
            {popup.type === 'success' ? (
              <div className="w-20 h-20 mx-auto bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 dark:text-emerald-400 rounded-full flex items-center justify-center mb-5 transition-colors">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            ) : (
              <div className="w-20 h-20 mx-auto bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mb-5 transition-colors">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            )}

            {/* Judul & Pesan */}
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mb-2 transition-colors">
              {popup.type === 'success' ? 'Berhasil!' : 'Pendaftaran Gagal'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-8 leading-relaxed transition-colors">{popup.message}</p>

            {/* Aksi Dinamis */}
            {popup.type === 'success' ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-6 h-6 border-4 border-emerald-500 dark:border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 transition-colors">
                  Mengarahkan ke halaman login...
                </p>
              </div>
            ) : (
              <button 
                onClick={() => setPopup({ ...popup, show: false })}
                className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3.5 rounded-xl transition-colors"
              >
                Tutup & Coba Lagi
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}