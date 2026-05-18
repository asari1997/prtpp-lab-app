// src/app/(public)/kontak/page.tsx
'use client';

import { Phone, User, ShieldAlert, MapPin, Building } from 'lucide-react';

export default function KontakPage() {
  // Data PIC ditambahkan kelas dark: untuk setiap warna
  const dataPIC = [
    {
      lokasi: 'Lab Terpadu / Lantai 1',
      warna: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-900/50',
      pengelola: [
        { nama: 'Lucky Prabowo', whatsapp: '6285157313633' },
        { nama: 'Indrawati Dian', whatsapp: '6282137344474' }
      ]
    },
    {
      lokasi: 'Lab Terpadu / Lantai 2',
      warna: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50',
      pengelola: [
        { nama: 'Noorendra L P', whatsapp: '6287738805755' },
        { nama: 'Setiawan Martono', whatsapp: '6281364449686' }
      ]
    },
    {
      lokasi: 'Lab Terpadu / Lantai 3',
      warna: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/50',
      pengelola: [
        { nama: 'Ekky Novia', whatsapp: '6281287820560' },
        { nama: 'Kristianto Adi', whatsapp: '6281328226220' }
      ]
    },
    {
      lokasi: 'CWS / Lantai 3',
      warna: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50',
      pengelola: [
        { nama: 'Adhi Priyo P', whatsapp: '6282134922731' },
        { nama: 'Nungki Hapsari', whatsapp: '6281278202404' }
      ]
    },
    {
      lokasi: 'GMP',
      warna: 'bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-900/50',
      pengelola: [
        { nama: 'Pramono', whatsapp: '6285754006798' }
      ]
    },
    {
      lokasi: 'Invivo',
      warna: 'bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 border-teal-100 dark:border-teal-900/50',
      pengelola: [
        { nama: 'Nur Adianto', whatsapp: '6285228876644' }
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
            Pusat bantuan layanan administrasi, teknis penggunaan instrumen, dan pelaporan insiden laboratorium PRTPP BRIN.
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
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Pengelola Laboratorium (PIC)</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 transition-colors">
            Hubungi pengelola ruangan sesuai dengan gedung dan lantai untuk panduan teknis dan penjadwalan.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dataPIC.map((lokasiData, idx) => (
              <div key={idx} className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-transparent hover:border-transparent hover:shadow-lg transition-all duration-300 ${lokasiData.warna}`}>
                
                {/* Header Lokasi */}
                <div className="flex items-center gap-3 mb-6 border-b border-inherit pb-4 opacity-90">
                  <Building className="w-5 h-5" />
                  <h3 className="text-lg font-extrabold">{lokasiData.lokasi}</h3>
                </div>

                {/* Daftar PIC di lokasi tersebut */}
                <div className="flex flex-col gap-4">
                  {lokasiData.pengelola.map((pic, pIdx) => (
                    <div key={pIdx} className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100 transition-colors">
                        <User className="w-4 h-4 text-slate-400 dark:text-slate-500" /> 
                        {pic.nama}
                      </div>
                      <a 
                        href={`https://wa.me/${pic.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex justify-center items-center gap-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 py-2 rounded-xl text-sm font-bold transition-colors shadow-sm"
                      >
                        <Phone className="w-4 h-4 text-green-500 dark:text-green-400" /> WhatsApp
                      </a>
                    </div>
                  ))}
                </div>

              </div>
            ))}
          </div>
        </div>

        {/* 4. ALAMAT LOKASI */}
        <div className="mt-16 mb-8 text-center bg-slate-100 dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 transition-colors duration-300">
          <MapPin className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-4 transition-colors" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2 transition-colors">Lokasi Laboratorium PRTPP</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed transition-colors">
            Kawasan Sains dan Teknologi (KST) Umar Anggara Jenie Gunungkidul. 
            Gedung Pusat Riset Teknologi dan Proses Pangan (PRTPP) - Badan Riset dan Inovasi Nasional.
          </p>
        </div>

      </div>
    </div>
  );
}