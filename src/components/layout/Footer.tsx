// src/components/layout/Footer.tsx
import Link from 'next/link';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-100 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Seksi Kutipan - Minimalis & Memotivasi */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-14">
          <div className="w-8 h-1 bg-blue-500 rounded-full mb-6"></div>
          <p className="text-lg text-slate-600 font-medium italic leading-relaxed">
            "Penelitian bukan sekadar mencari jawaban, melainkan merayakan rasa ingin tahu. Selamat bereksperimen dan ciptakan inovasi hebat hari ini!"
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 mb-10">
          
          {/* Kolom 1: Identitas (Porsi lebih lebar) */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              {/* Efek grayscale yang akan berwarna saat di-hover */}
              <img src="/logo-brin.png" alt="Logo BRIN" className="h-8 w-auto grayscale hover:grayscale-0 transition-all duration-500" />
              <span className="text-xl font-extrabold text-slate-800 tracking-tight">
                PRTPP<span className="text-blue-600">Lab</span>
              </span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed pr-4">
              Sistem Informasi Laboratorium Terpadu. Mendukung tata kelola riset yang efisien untuk mewujudkan kemandirian teknologi pangan nasional.
            </p>
          </div>

          {/* Kolom 2: Navigasi (Sederhana & Bersih) */}
          <div className="md:col-span-3">
            <h3 className="text-[11px] font-black text-slate-400 mb-5 uppercase tracking-widest">Tautan Bantuan</h3>
            <ul className="space-y-3 text-sm text-slate-600 font-medium">
              <li><Link href="/panduan" className="hover:text-blue-600 transition-colors">Panduan Sistem</Link></li>
              <li><Link href="https://drive.google.com/file/d/1GLIKLYnBDY-pSNQGHB8aPESRwvq20_Mo/view" className="hover:text-blue-600 transition-colors">SOP Laboratorium</Link></li>
              <li><Link href="/kontak" className="hover:text-blue-600 transition-colors">Dukungan Teknis</Link></li>
            </ul>
          </div>

          {/* Kolom 3: Pengembang (Tipografi tanpa kotak background) */}
          <div className="md:col-span-4">
            <h3 className="text-[11px] font-black text-slate-400 mb-5 uppercase tracking-widest">Dikembangkan Oleh</h3>
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-extrabold text-slate-800">Ahmad Hasan As'ari</p>
              <p className="text-sm text-slate-500 font-medium">Pusat Riset Teknologi dan Proses Pangan</p>
              <p className="text-xs text-slate-400 mt-1">Badan Riset dan Inovasi Nasional (BRIN)</p>
            </div>
          </div>

        </div>

        {/* Garis Bawah: Copyright & Status Server */}
        <div className="border-t border-slate-100 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-400 font-medium">
            &copy; {currentYear} PRTPPLab. Seluruh Hak Cipta Dilindungi.
          </p>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 m-auto bg-emerald-500"></span>
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Sistem Aktif
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}