// src/components/ui/AlatCard.tsx
import { KatalogAlat } from '@/types/database.types';
import Link from 'next/link';

interface AlatCardProps {
  alat: KatalogAlat;
}

export default function AlatCard({ alat }: AlatCardProps) {
  const isAvailable = alat.status_operasional === 'Tersedia';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Tersedia': return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50';
      case 'Perbaikan': return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50';
      case 'Rusak': return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50';
      default: return 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg dark:hover:shadow-blue-900/10 transition-all duration-300 group flex flex-col h-full">
      {/* Area Gambar / Placeholder */}
      <div className="h-48 bg-slate-100 dark:bg-slate-800 relative overflow-hidden flex items-center justify-center transition-colors">
        {alat.spesifikasi?.gambar ? (
          <img 
            src={alat.spesifikasi.gambar} 
            alt={alat.nama_alat} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-100 dark:opacity-90"
          />
        ) : (
          <div className="text-slate-400 dark:text-slate-600 font-bold text-3xl tracking-widest opacity-30 select-none transition-colors">
            {alat.nama_alat.substring(0, 3).toUpperCase()}
          </div>
        )}
        
        {/* Badge Status */}
        <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-sm transition-colors ${getStatusColor(alat.status_operasional)}`}>
          {alat.status_operasional}
        </span>
      </div>

      {/* Detail Alat */}
      <div className="p-6 flex flex-col flex-grow">
        <div className="mb-4">
          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1 block transition-colors">
            {alat.kategori} • {alat.lokasi}
          </span>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {alat.nama_alat}
          </h3>
        </div>

        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 line-clamp-2 transition-colors">
          {alat.spesifikasi?.desc}
        </p>

        {/* Info Spek Kunci (Dilindungi agar tidak error object) */}
        {alat.spesifikasi?.spekKunci && (
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800 mb-6 mt-auto transition-colors">
            <div className="flex justify-between items-center text-sm">
              {typeof alat.spesifikasi.spekKunci === 'object' ? (
                <>
                  <span className="text-slate-500 dark:text-slate-400 font-medium transition-colors">{alat.spesifikasi.spekKunci.label}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 transition-colors">{alat.spesifikasi.spekKunci.value}</span>
                </>
              ) : (
                <>
                  <span className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Spesifikasi</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 transition-colors">{alat.spesifikasi.spekKunci}</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Tombol Aksi */}
        <div className="mt-6">
          {isAvailable ? (
            <Link 
              href={`/reservasi/${alat.id}`}
              className="w-full block text-center bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white py-3 rounded-xl font-bold transition-all shadow-md hover:shadow-blue-200 dark:hover:shadow-none active:scale-95"
            >
              Reservasi Alat
            </Link>
          ) : (
            <button disabled className="w-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 py-3 rounded-xl font-bold cursor-not-allowed border border-slate-200 dark:border-slate-700 transition-colors">
              Tidak Tersedia
            </button>
          )}
        </div>
      </div>
    </div>
  );
}