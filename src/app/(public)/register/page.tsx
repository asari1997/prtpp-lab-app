// src/app/(public)/register/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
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

  // State untuk Kelris Lainnya
  const [isKelrisLainnya, setIsKelrisLainnya] = useState(false);

  // State untuk Masa Riset Eksternal
  const [jenjangTerpilih, setJenjangTerpilih] = useState('');
  const [tanggalMulaiRiset, setTanggalMulaiRiset] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // State Pakta Integritas & Kerahasiaan Data
  const [setujuTataTertib, setSetujuTataTertib] = useState(false);
  const [setujuKerahasiaan, setSetujuKerahasiaan] = useState(false);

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

  // Kalkulasi Otomatis Tanggal Akhir Riset Berdasarkan Jenjang
  const { tanggalSelesaiRiset, durasiBulan } = useMemo(() => {
    if (!tanggalMulaiRiset) return { tanggalSelesaiRiset: '', durasiBulan: 6 };

    const lowerJenjang = jenjangTerpilih.toLowerCase();
    let bulan = 6; // Default 6 bulan untuk S1, S2, S3, MBKM, Magang

    if (lowerJenjang.includes('postdoc') || lowerJenjang.includes('visiting')) {
      bulan = 12; // 1 Tahun untuk Postdoc
    }

    const startDate = new Date(tanggalMulaiRiset);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + bulan);

    return {
      tanggalSelesaiRiset: endDate.toISOString().split('T')[0],
      durasiBulan: bulan
    };
  }, [jenjangTerpilih, tanggalMulaiRiset]);

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!setujuTataTertib || !setujuKerahasiaan) {
      setPopup({
        show: true,
        type: 'error',
        message: 'Harap membaca dan menyetujui seluruh ketentuan tata tertib serta pakta kerahasiaan data sebelum mendaftar.'
      });
      return;
    }

    setIsLoading(true);
    const formElement = e.currentTarget; 
    const formData = new FormData(formElement);
    
    // Logika Kelris Internal
    if (tipeUser === 'Internal') {
      const kelrisDropdown = formData.get('kelris_dropdown');
      if (kelrisDropdown === 'LAINNYA') {
        formData.set('asal_kelris', formData.get('usulan_kelris') as string);
        formData.set('butuh_verifikasi', 'true');
      } else {
        formData.set('asal_kelris', kelrisDropdown as string);
        formData.set('butuh_verifikasi', 'false');
      }
    } else {
      // Set tanggal durasi riset ke payload
      formData.set('tanggal_mulai_riset', tanggalMulaiRiset);
      formData.set('tanggal_selesai_riset', tanggalSelesaiRiset);
      formData.set('durasi_bulan_riset', durasiBulan.toString());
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
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 sm:p-10 transition-colors duration-300">
        
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Pendaftaran Akun Riset</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors">Laboratorium Pusat Riset Teknologi dan Proses Pangan (PRTPP) - BRIN</p>
        </div>

        {/* Toggle Tipe Pengguna */}
        <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1.5 rounded-2xl mb-8 transition-colors">
          <button
            type="button"
            onClick={() => { setTipeUser('Eksternal'); setPopup({ ...popup, show: false }); setIsKelrisLainnya(false); }}
            className={`flex-1 py-3 text-xs sm:text-sm font-bold rounded-xl transition-all duration-300 cursor-pointer ${
              tipeUser === 'Eksternal' 
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            🎓 Non-BRIN (Mahasiswa / Eksternal)
          </button>
          <button
            type="button"
            onClick={() => { setTipeUser('Internal'); setPopup({ ...popup, show: false }); }}
            className={`flex-1 py-3 text-xs sm:text-sm font-bold rounded-xl transition-all duration-300 cursor-pointer ${
              tipeUser === 'Internal' 
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            🔬 Periset BRIN (Internal)
          </button>
        </div>

        <form onSubmit={handleRegister} className="space-y-6">
          <input type="hidden" name="tipe_user" value={tipeUser} />

          {/* Bagian 1: Data Pokok Pengguna */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              1. Identitas Akun
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Lengkap</label>
                <input type="text" name="nama_lengkap" required placeholder="Nama lengkap sesuai KTP/KTM" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email Aktif</label>
                <input type="email" name="email" required placeholder="nama@email.com" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">No. WhatsApp Aktif</label>
                <input type="tel" name="no_hp" required placeholder="08xxxxxxxxxx" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kata Sandi</label>
                <input type="password" name="password" required placeholder="Minimal 6 karakter" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors" />
              </div>
            </div>
          </div>

          {/* Bagian 2: Khusus Internal BRIN */}
          {tipeUser === 'Internal' && (
            <div className="p-5 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/40 rounded-2xl space-y-4">
              <h3 className="text-xs font-black text-blue-800 dark:text-blue-400 uppercase tracking-wider">
                2. Detail Afiliasi BRIN
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">NIP</label>
                  <input type="text" name="nip" required={tipeUser === 'Internal'} placeholder="1980xxxxxx" className="w-full px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-colors" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kelompok Riset (Kelris)</label>
                  <select 
                    name="kelris_dropdown" 
                    required={tipeUser === 'Internal'} 
                    onChange={(e) => setIsKelrisLainnya(e.target.value === 'LAINNYA')}
                    className="w-full px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-800 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm cursor-pointer"
                  >
                    <option value="">-- Pilih Kelompok Riset --</option>
                    {opsiKelris.map((val, idx) => (
                      <option key={idx} value={val}>{val}</option>
                    ))}
                    <option value="LAINNYA" className="font-bold text-blue-600">+ Usulkan Kelris Baru...</option>
                  </select>

                  {isKelrisLainnya && (
                    <div className="mt-2.5 animate-in fade-in slide-in-from-top-1">
                      <input 
                        type="text" 
                        name="usulan_kelris" 
                        required={isKelrisLainnya} 
                        placeholder="Ketik nama Kelris yang diusulkan..." 
                        className="w-full px-4 py-2.5 rounded-xl border-2 border-blue-300 dark:border-blue-700 focus:ring-2 focus:ring-blue-500 outline-none bg-blue-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs" 
                      />
                      <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 font-medium leading-tight">
                        *Usulan ini akan diverifikasi oleh Admin/Superadmin Lab.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Bagian 2: Khusus Eksternal (Non-BRIN) */}
          {tipeUser === 'Eksternal' && (
            <div className="p-5 bg-amber-50/60 dark:bg-amber-900/10 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl space-y-4">
              <h3 className="text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                2. Afiliasi Akademik & Masa Izin Riset
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Instansi / Universitas Asal</label>
                  <input 
                    type="text" 
                    name="instansi" 
                    list="list-instansi"
                    required={tipeUser === 'Eksternal'} 
                    placeholder="Pilih atau ketik instansi..." 
                    className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm" 
                  />
                  <datalist id="list-instansi">
                    {opsiInstansi.map((val, idx) => <option key={idx} value={val} />)}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Fakultas / Program Studi</label>
                  <input type="text" name="program_studi" required={tipeUser === 'Eksternal'} placeholder="Misal: Teknologi Pangan" className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Jenjang Riset</label>
                  <select 
                    name="jenjang" 
                    required={tipeUser === 'Eksternal'} 
                    value={jenjangTerpilih}
                    onChange={(e) => setJenjangTerpilih(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm cursor-pointer"
                  >
                    <option value="">Pilih jenjang riset...</option>
                    {opsiJenjang.map((val, idx) => (
                      <option key={idx} value={val}>{val}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">NIM / NIK / ID Identitas</label>
                  <input type="text" name="nim_nik" required={tipeUser === 'Eksternal'} placeholder="Nomor Induk Mahasiswa/KTP" className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm" />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Host Pembimbing (Periset PRTPP BRIN)</label>
                  <select name="host_id" required={tipeUser === 'Eksternal'} className="w-full px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800 focus:ring-2 focus:ring-amber-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm cursor-pointer">
                    <option value="">Pilih periset host pembimbing Anda...</option>
                    {researchers.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.nama_lengkap} {res.asal_kelris ? `(${res.asal_kelris})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Masa Izin Riset Otomatis */}
                <div className="md:col-span-2 pt-2 border-t border-amber-200/50 dark:border-amber-900/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        📅 Tanggal Mulai Riset
                      </label>
                      <input 
                        type="date" 
                        name="tanggal_mulai_riset"
                        value={tanggalMulaiRiset}
                        onChange={(e) => setTanggalMulaiRiset(e.target.value)}
                        required={tipeUser === 'Eksternal'}
                        className="w-full px-4 py-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        ⏳ Estimasi Batas Masa Riset ({durasiBulan} Bulan)
                      </label>
                      <div className="w-full px-4 py-2.5 rounded-xl border border-amber-200/80 dark:border-amber-800/80 bg-amber-100/50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 text-sm font-bold flex items-center justify-between">
                        <span>{new Date(tanggalSelesaiRiset || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                        <span className="text-[10px] bg-amber-200 dark:bg-amber-900/60 px-2 py-0.5 rounded-md uppercase tracking-wider">Otomatis</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-400/80 mt-2 leading-relaxed">
                    *Masa izin riset diberikan selama {durasiBulan} bulan sesuai standar jenjang {jenjangTerpilih || 'riset'}. Apabila penelitian belum selesai pada tanggal tersebut, Anda dapat mengajukan <strong>Perpanjangan Riset</strong> melalui menu Layanan di Dasbor.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bagian 3: Pakta Integritas, K3, & Kerahasiaan Data (Wajib) */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span>📋</span> Pakta Integritas & Kepatuhan Laboratorium
            </h3>

            {/* Checkbox 1: Tata Tertib & K3 */}
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={setujuTataTertib}
                onChange={(e) => setSetujuTataTertib(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0 cursor-pointer" 
              />
              <span className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                Saya menyetujui untuk <strong>mematuhi seluruh Tata Tertib Laboratorium PRTPP BRIN</strong>, mengenakan APD lengkap, mengoperasikan instrumen sesuai SOP, serta menjaga kebersihan dan keutuhan fasilitas alat riset.
              </span>
            </label>

            {/* Checkbox 2: Kerahasiaan Data & IP */}
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={setujuKerahasiaan}
                onChange={(e) => setSetujuKerahasiaan(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0 cursor-pointer" 
              />
              <span className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                Saya bersedia <strong>menjaga kerahasiaan data (Non-Disclosure Agreement)</strong>, formula, parameter penelitian, serta hak kekayaan intelektual milik kelompok riset dan fasilitas BRIN yang saya akses selama pelaksanaan penelitian.
              </span>
            </label>
          </div>

          <button 
            type="submit" 
            disabled={isLoading || !setujuTataTertib || !setujuKerahasiaan}
            className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-extrabold py-3.5 rounded-xl transition-all shadow-md mt-6 flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Mendaftarkan Akun...</span>
              </>
            ) : "Setujui & Daftarkan Akun"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Sudah memiliki akun?{' '}
          <Link href="/login" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
            Masuk di sini
          </Link>
        </div>
      </div>

      {/* POPUP MODAL STATUS */}
      {popup.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center animate-in fade-in zoom-in duration-200 border border-slate-100 dark:border-slate-800">
            {popup.type === 'success' ? (
              <div className="w-16 h-16 mx-auto bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            ) : (
              <div className="w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            )}

            <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-2">
              {popup.type === 'success' ? 'Pendaftaran Berhasil!' : 'Pendaftaran Gagal'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">{popup.message}</p>

            {popup.type === 'success' ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-5 h-5 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Mengarahkan ke halaman login...
                </p>
              </div>
            ) : (
              <button 
                onClick={() => setPopup({ ...popup, show: false })}
                className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3 rounded-xl text-xs transition-colors"
              >
                Tutup & Perbaiki
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}