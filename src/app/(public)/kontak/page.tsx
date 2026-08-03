// src/app/(public)/kontak/page.tsx
'use client';

import { Phone, ShieldAlert, MapPin, Building, Star } from 'lucide-react';
import Image from 'next/image';

export default function KontakPage() {
  const dataPIC = [
    // --- KOTAK 1: KOORDINATOR UTAMA LAB ---
    {
      lokasi: 'Koordinator Utama Lab',
      warna: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50 shadow-sm', // Warna spesial untuk koordinator utama
      icon: <Star className="w-5 h-5 text-indigo-500" />,
      pengelola: [
        { 
          nama: 'Khoirun Nisa, S.Si., M.Sc., Ph.D', 
          whatsapp: '628174110461',
          // Contoh pemanggilan foto. Pastikan file ada di public/foto-pic/khoirun-nisa.jpg
          foto: '/foto-pic/khoirun.png'
        }
      ]
    },
    // --- KOTAK SELANJUTNYA: KOORDINATOR LANTAI ---
    {
      lokasi: 'Lab Terpadu Lt. 1',
      warna: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'Dr. Suratno, S.Si, M.Sc.', 
          whatsapp: '628158793298',
          foto: '/foto-pic/suratno.png'
        }
      ]
    },
    {
      lokasi: 'Lab Terpadu Lt. 2',
      warna: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'drh. Ade Erma Suryani, M.Sc.', 
          whatsapp: '6281330559398',
          foto: '/foto-pic/ade.png'
        }
      ]
    },
    {
      lokasi: 'Lab GMP Lt. 1',
      warna: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'Dr. Rina Wahyuningsih', 
          whatsapp: '6283154819123',
          foto: '/foto-pic/rina.png'
        }
      ]
    },
    {
      lokasi: 'Lab GMP Lt. 2',
      warna: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border-orange-100 dark:border-orange-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'Dr. Teguh Wahyono, M.Si.', 
          whatsapp: '6287809268855',
          foto: '/foto-pic/teguh.png'
        }
      ]
    },
    {
      lokasi: 'Lab IN VIVO Lt. 1',
      warna: 'bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 border-teal-100 dark:border-teal-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'Mirwan Ardiansyah Karim, ST, MT', 
          whatsapp: '628159294900',
          foto: '/foto-pic/mirwan.png'
        }
      ]
    },
    {
      lokasi: 'Lab IN VIVO Lt. 2',
      warna: 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-400 border-cyan-100 dark:border-cyan-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'Abdul Wafi, M.Si, Ph.D', 
          whatsapp: '6281333046519',
          foto: '/foto-pic/wafi.png'
        }
      ]
    },
    {
      lokasi: 'Lab Mikrobiologi Lt. 3',
      warna: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 border-purple-100 dark:border-purple-900/50',
      icon: <Building className="w-5 h-5" />,
      pengelola: [
        { 
          nama: 'Dr. Lusty Istiqomah, M. Biotech.', 
          whatsapp: '6281314545209',
          foto: '/foto-pic/lusty.png'
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 transition-colors duration-300">
      
      {/* 1. HEADER SECTION */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-16 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight transition-colors">Hubungi Kami</h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto transition-colors">
            Pusat bantuan layanan administrasi, teknis penggunaan instrumen, dan pelaporan insiden Laboratorium Proses Pangan ORPP Gunungkidul BRIN.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-8">
        
        {/* 2. EMERGENCY CONTACT (K3) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl dark:shadow-none border border-slate-100 dark:border-slate-800 p-6 md:p-8 mb-12 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden transition-colors duration-300">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-50 dark:bg-red-900/20 rounded-full -mr-16 -mt-16 opacity-50 transition-colors"></div>
          
          <div className="flex items-start gap-5 relative z-10">
            <div className="p-4 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded-2xl flex-shrink-0 transition-colors">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Layanan Darurat K3</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed transition-colors">
                Segera hubungi tim Keselamatan dan Kesehatan Kerja (K3) apabila terjadi insiden, 
                seperti tumpahan bahan kimia berbahaya, korsleting listrik, atau kecelakaan kerja di dalam laboratorium.
              </p>
            </div>
          </div>
          
          <div className="w-full md:w-auto flex flex-col gap-3 relative z-10">
            <a 
              href="https://wa.me/6285725766698"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 bg-red-600 dark:bg-red-600 hover:bg-red-700 dark:hover:bg-red-500 text-white font-bold py-3 px-6 rounded-xl transition shadow-md whitespace-nowrap"
            >
              <Phone className="w-4 h-4" /> Lapor Darurat (WA)
            </a>
          </div>
        </div>

        {/* 3. PIC LABORATORIUM (GRID CARDS) */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Koordinator Laboratorium</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 transition-colors">
            Hubungi koordinator (PIC) ruangan sesuai dengan gedung dan lantai untuk panduan teknis dan penjadwalan.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {dataPIC.map((lokasiData, idx) => (
              <div key={idx} className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-transparent hover:border-transparent hover:shadow-lg transition-all duration-300 flex flex-col ${lokasiData.warna}`}>
                
                {/* Header Lokasi */}
                <div className="flex items-center gap-3 mb-6 border-b border-inherit pb-4 opacity-90 shrink-0">
                  {lokasiData.icon}
                  <h3 className="text-sm font-extrabold uppercase tracking-wide">{lokasiData.lokasi}</h3>
                </div>

                {/* Daftar Koordinator di lokasi tersebut */}
                <div className="flex flex-col gap-6 flex-1">
                  {lokasiData.pengelola.map((pic, pIdx) => {
                    // Ekstrak nama asli (tanpa gelar) untuk inisial foto profil
                    const namaAsli = pic.nama.replace(/^(Dr\.|drh\.)\s*/i, '').split(',')[0].trim();
                    
                    return (
                      <div key={pIdx} className="flex flex-col h-full justify-between gap-4">
                        
                        {/* Bagian Profil (Foto + Nama) */}
                        <div className="flex items-start gap-3">
                          {/* Foto Profil / Inisial */}
                          <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center bg-slate-100 dark:bg-slate-800 relative">
                            {pic.foto ? (
                              <Image 
                                src={pic.foto} 
                                alt={`Foto ${pic.nama}`} 
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <span className="font-bold text-lg text-slate-400 dark:text-slate-500">
                                {namaAsli.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          
                          {/* Teks Nama & Jabatan */}
                          <div>
                            <p className="font-bold text-sm text-slate-800 dark:text-slate-100 transition-colors leading-tight">
                              {pic.nama}
                            </p>
                            <p className="text-[10px] uppercase tracking-wider font-bold opacity-70 mt-1">Koordinator</p>
                          </div>
                        </div>

                        {/* Tombol Kontak WhatsApp */}
                        <a 
                          href={`https://wa.me/${pic.whatsapp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex justify-center items-center gap-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 py-2.5 rounded-xl text-sm font-bold transition-colors shadow-sm mt-auto"
                        >
                          <Phone className="w-4 h-4 text-green-500 dark:text-green-400" /> Hubungi via WA
                        </a>
                        
                      </div>
                    );
                  })}
                </div>

              </div>
            ))}
          </div>
        </div>

        {/* 4. ALAMAT LOKASI */}
        <div className="mt-16 mb-8 text-center bg-slate-100 dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 transition-colors duration-300">
          <MapPin className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-4 transition-colors" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Lokasi Laboratorium Proses Pangan Gunungkidul</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed transition-colors">
            Kawasan Sains dan Teknologi (KST) Umar Anggara Jenie Gunungkidul. <br/>
            Gedung Pusat Riset Teknologi dan Proses Pangan (PRTPP) - Badan Riset dan Inovasi Nasional.
          </p>
        </div>

      </div>
    </div>
  );
}