// src/app/(public)/kontak/page.tsx
'use client';

import { Phone, User, ShieldAlert, MapPin, Building } from 'lucide-react';

export default function KontakPage() {
  // Data PIC berdasarkan infografis tabel
  const dataPIC = [
    {
      lokasi: 'Lab Terpadu / Lantai 1',
      warna: 'bg-blue-50 text-blue-700 border-blue-100',
      pengelola: [
        { nama: 'Lucky Prabowo', whatsapp: '6285157313633' },
        { nama: 'Indrawati Dian', whatsapp: '6282137344474' }
      ]
    },
    {
      lokasi: 'Lab Terpadu / Lantai 2',
      warna: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      pengelola: [
        { nama: 'Noorendra L P', whatsapp: '6287738805755' },
        { nama: 'Setiawan Martono', whatsapp: '6281364449686' }
      ]
    },
    {
      lokasi: 'Lab Terpadu / Lantai 3',
      warna: 'bg-amber-50 text-amber-700 border-amber-100',
      pengelola: [
        { nama: 'Ekky Novia', whatsapp: '6281287820560' },
        { nama: 'Kristianto Adi', whatsapp: '6281328226220' }
      ]
    },
    {
      lokasi: 'CWS / Lantai 3',
      warna: 'bg-indigo-50 text-indigo-700 border-indigo-100',
      pengelola: [
        { nama: 'Adhi Priyo P', whatsapp: '6282134922731' },
        { nama: 'Nungki Hapsari', whatsapp: '6281278202404' }
      ]
    },
    {
      lokasi: 'GMP',
      warna: 'bg-rose-50 text-rose-700 border-rose-100',
      pengelola: [
        { nama: 'Pramono', whatsapp: '6285754006798' }
      ]
    },
    {
      lokasi: 'Invivo',
      warna: 'bg-teal-50 text-teal-700 border-teal-100',
      pengelola: [
        { nama: 'Nur Adianto', whatsapp: '6285228876644' }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      
      {/* 1. HEADER SECTION */}
      <div className="bg-white border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Hubungi Kami</h1>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
            Pusat bantuan layanan administrasi, teknis penggunaan instrumen, dan pelaporan insiden laboratorium PRTPP BRIN.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-8">
        
        {/* 2. EMERGENCY CONTACT (K3) */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-8 mb-12 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-50 rounded-full -mr-16 -mt-16 opacity-50"></div>
          
          <div className="flex items-start gap-5 relative z-10">
            <div className="p-4 bg-red-100 text-red-600 rounded-2xl flex-shrink-0">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-800 mb-2">Layanan Darurat K3</h2>
              <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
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
              className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-xl transition shadow-md whitespace-nowrap"
            >
              <Phone className="w-4 h-4" /> Lapor Darurat (WA)
            </a>
          </div>
        </div>

        {/* 3. PIC LABORATORIUM (GRID CARDS) */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Pengelola Laboratorium (PIC)</h2>
          <p className="text-sm text-slate-500 mb-8">
            Hubungi pengelola ruangan sesuai dengan gedung dan lantai untuk panduan teknis dan penjadwalan.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dataPIC.map((lokasiData, idx) => (
              <div key={idx} className={`bg-white rounded-3xl p-6 border-2 hover:shadow-lg transition-all duration-300 ${lokasiData.warna}`}>
                
                {/* Header Lokasi */}
                <div className="flex items-center gap-3 mb-6 border-b border-inherit pb-4 opacity-90">
                  <Building className="w-5 h-5" />
                  <h3 className="text-lg font-extrabold">{lokasiData.lokasi}</h3>
                </div>

                {/* Daftar PIC di lokasi tersebut */}
                <div className="flex flex-col gap-4">
                  {lokasiData.pengelola.map((pic, pIdx) => (
                    <div key={pIdx} className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        <User className="w-4 h-4 text-slate-400" /> 
                        {pic.nama}
                      </div>
                      <a 
                        href={`https://wa.me/${pic.whatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex justify-center items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 py-2 rounded-xl text-sm font-bold transition-colors shadow-sm"
                      >
                        <Phone className="w-4 h-4 text-green-500" /> WhatsApp
                      </a>
                    </div>
                  ))}
                </div>

              </div>
            ))}
          </div>
        </div>

        {/* 4. ALAMAT LOKASI */}
        <div className="mt-16 mb-8 text-center bg-slate-100 rounded-3xl p-8 border border-slate-200">
          <MapPin className="w-8 h-8 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">Lokasi Laboratorium PRTPP</h3>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            Kawasan Sains dan Teknologi (KST) Umar Anggara Jenie Gunungkidul. 
            Gedung Pusat Riset Teknologi dan Proses Pangan (PRTPP) - Badan Riset dan Inovasi Nasional.
          </p>
        </div>

      </div>
    </div>
  );
}