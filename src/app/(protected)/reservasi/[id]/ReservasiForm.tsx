// src/app/(protected)/reservasi/[id]/ReservasiForm.tsx
'use client';

import { useState } from 'react';
import { submitReservasi } from '../../../../lib/actions/reservasi';

interface ReservasiFormProps {
  alatId: string;
}

export default function ReservasiForm({ alatId }: ReservasiFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage({ text: '', type: '' });

    const formData = new FormData(e.currentTarget);
    const result = await submitReservasi(formData);

    if (result && !result.success) {
      setMessage({ text: result.message, type: 'error' });
      setIsLoading(false);
    }
    // Jika berhasil, Server Action akan melakukan redirect otomatis
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 mt-8 space-y-6">
      <input type="hidden" name="alat_id" value={alatId} />

      {message.text && (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-bold border border-red-200">
          {message.text}
        </div>
      )}

      <div>
        <label className="block text-sm font-bold text-slate-700 mb-2">Tujuan Penggunaan Riset</label>
        <textarea 
          name="tujuan_riset" 
          required 
          rows={3}
          placeholder="Jelaskan secara singkat keperluan penggunaan instrumen ini..." 
          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition"
        ></textarea>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Tanggal</label>
          <input type="date" name="tanggal" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition" />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Jam Mulai</label>
          {/* Ubah name menjadi waktu_mulai_rencana */}
          <input type="time" name="waktu_mulai_rencana" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition" />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Jam Selesai</label>
          {/* Ubah name menjadi waktu_selesai_rencana */}
          <input type="time" name="waktu_selesai_rencana" required className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm transition" />
        </div>
      </div>

      <button 
        type="submit" 
        disabled={isLoading}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition shadow-md mt-4 disabled:opacity-70"
      >
        {isLoading ? "Memproses Reservasi..." : "Ajukan Reservasi"}
      </button>
    </form>
  );
}