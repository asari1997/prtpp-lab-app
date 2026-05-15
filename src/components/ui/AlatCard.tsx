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
      case 'Tersedia': return 'bg-green-100 text-green-700 border-green-200';
      case 'Perbaikan': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Rusak': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all group flex flex-col h-full">
      {/* Area Gambar / Placeholder */}
      <div className="h-48 bg-slate-100 relative overflow-hidden flex items-center justify-center">
        {alat.spesifikasi?.gambar ? (
          <img 
            src={alat.spesifikasi.gambar} 
            alt={alat.nama_alat} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="text-slate-400 font-bold text-3xl tracking-widest opacity-30 select-none">
            {alat.nama_alat.substring(0, 3).toUpperCase()}
          </div>
        )}
        
        {/* Badge Status */}
        <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-sm ${getStatusColor(alat.status_operasional)}`}>
          {alat.status_operasional}
        </span>
      </div>

      {/* Detail Alat */}
      <div className="p-6 flex flex-col flex-grow">
        <div className="mb-4">
          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-1 block">
            {alat.kategori} • {alat.lokasi}
          </span>
          <h3 className="text-lg font-bold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors">
            {alat.nama_alat}
          </h3>
        </div>

        <p className="text-sm text-slate-500 mb-6 line-clamp-2">
          {alat.spesifikasi?.desc}
        </p>

        {/* Info Spek Kunci (Dilindungi agar tidak error object) */}
        {alat.spesifikasi?.spekKunci && (
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 mb-6 mt-auto">
            <div className="flex justify-between items-center text-sm">
              {typeof alat.spesifikasi.spekKunci === 'object' ? (
                <>
                  <span className="text-slate-500 font-medium">{alat.spesifikasi.spekKunci.label}</span>
                  <span className="font-bold text-slate-800">{alat.spesifikasi.spekKunci.value}</span>
                </>
              ) : (
                <>
                  <span className="text-slate-500 font-medium">Spesifikasi</span>
                  <span className="font-bold text-slate-800">{alat.spesifikasi.spekKunci}</span>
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
              className="w-full block text-center bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all shadow-md hover:shadow-blue-200 active:scale-95"
            >
              Reservasi Alat
            </Link>
          ) : (
            <button disabled className="w-full bg-slate-100 text-slate-400 py-3 rounded-xl font-bold cursor-not-allowed border border-slate-200">
              Tidak Tersedia
            </button>
          )}
        </div>
      </div>
    </div>
  );
}