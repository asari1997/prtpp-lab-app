// src/app/(public)/panduan/page.tsx
'use client';

import Link from 'next/link';
import { FileText, Download, Eye, Info, User, ShieldCheck, Settings } from 'lucide-react';

export default function PanduanPage() {
  const listPanduan = [
    {
      title: 'Panduan Peneliti',
      desc: 'Alur registrasi, reservasi alat, dan pengajuan bahan untuk internal & eksternal.',
      icon: <User className="w-6 h-6 text-blue-600" />,
      file: 'https://drive.google.com/file/d/1sGOQyUsHFrvKOg46cCkSaoDDi2rTR_Nv/view?usp=sharing',
      color: 'bg-blue-50',
    },
    {
      title: 'Panduan Admin Lab',
      desc: 'Prosedur verifikasi akun, persetujuan jadwal, dan manajemen stok inventaris.',
      icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
      file: 'https://drive.google.com/file/d/1WzMlsvowQqeIDkr1BjEcy1rYJSULu9e2/view?usp=sharing',
      color: 'bg-emerald-50',
    },
    {
      title: 'Panduan Superadmin',
      desc: 'Konfigurasi master data sistem dan pengaturan otorisasi peran pengguna.',
      icon: <Settings className="w-6 h-6 text-purple-600" />,
      file: 'https://drive.google.com/file/d/1b_HOo-3nP19qKSchU6gFJiLs5CscHCID/view?usp=drive_link',
      color: 'bg-purple-50',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* 1. HERO SECTION */}
      <div className="bg-white border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Pusat Panduan Sistem</h1>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
            Temukan informasi lengkap mengenai alur penggunaan layanan laboratorium PRTPP BRIN, 
            mulai dari administrasi hingga teknis operasional.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 -mt-8">
        {/* 2. INFOGRAFIS SECTION */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden mb-12">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Info className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">Alur Cepat Layanan (Infografis)</h2>
            </div>
            <a 
              href="https://i.ibb.co.com/xKfm3dD5/infografis-prtpp.png" 
              target="_blank" 
              className="text-sm font-bold text-blue-600 hover:underline"
            >
              Buka Full Screen
            </a>
          </div>
          <div className="p-4 bg-slate-50">
            {/* Ganti src dengan nama file infografis Anda */}
            <img 
              src="https://i.ibb.co.com/xKfm3dD5/infografis-prtpp.png" 
              alt="Infografis Alur PRTPPLab" 
              className="w-full h-auto rounded-xl shadow-sm border border-slate-200"
            />
          </div>
        </div>

        {/* 3. DOWNLOAD PDF SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {listPanduan.map((item, idx) => (
            <div key={idx} className="bg-white p-6 rounded-3xl shadow-lg border border-slate-100 flex flex-col hover:shadow-xl transition-shadow">
              <div className={`w-12 h-12 ${item.color} rounded-2xl flex items-center justify-center mb-4`}>
                {item.icon}
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">{item.title}</h3>
              <p className="text-sm text-slate-500 mb-6 flex-grow">{item.desc}</p>
              
              <div className="flex flex-col gap-2">
                <a 
                  href={item.file} 
                  target="_blank"
                  className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition"
                >
                  <Eye className="w-4 h-4" /> Pratinjau
                </a>
                <a 
                  href={item.file} 
                  download 
                  className="flex items-center justify-center gap-2 w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition"
                >
                  <Download className="w-4 h-4" /> Unduh PDF
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* 4. HELP SECTION */}
        <div className="bg-blue-600 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <h3 className="text-xl font-bold mb-1">Masih bingung dengan alur sistem?</h3>
            <p className="text-blue-100 opacity-90">Tim IT dan Admin Lab kami siap membantu kendala teknis Anda.</p>
          </div>
          <Link 
            href="/kontak" 
            className="px-8 py-3 bg-white text-blue-600 font-extrabold rounded-full hover:bg-blue-50 transition shadow-lg whitespace-nowrap"
          >
            Hubungi Dukungan
          </Link>
        </div>
      </div>
    </div>
  );
}