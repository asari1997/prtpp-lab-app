'use client';

import { useState } from 'react';
import { createClient } from '../../../lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function FormPengumuman({ dataAwal }: { dataAwal: any }) {
  const [pesan, setPesan] = useState(dataAwal?.pesan || '');
  const [isAktif, setIsAktif] = useState(dataAwal?.is_aktif || false);
  const [isSaving, setIsSaving] = useState(false);
  const supabase = createClient();
  const router = useRouter();
  
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('pengumuman_global')
        .update({ 
          pesan: pesan, 
          is_aktif: isAktif,
          updated_at: new Date().toISOString() // Memaksa perubahan timestamp
        })
        .eq('id', 1);

      if (error) throw error;

      alert('Pengumuman berhasil diperbarui!');
      
      // Gunakan ini untuk memastikan Layout (Pita Merah) membaca data terbaru
      window.location.reload(); 
      
    } catch (error: any) {
      console.error("Error update:", error.message);
      alert('Gagal menyimpan: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <textarea 
        value={pesan} 
        onChange={(e) => setPesan(e.target.value)}
        rows={2} 
        className="w-full px-4 py-3 rounded-xl border border-rose-200 focus:ring-2 focus:ring-rose-500 outline-none text-sm resize-none"
        placeholder="Ketik pengumuman di sini..."
      ></textarea>
      
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-rose-800">
          <input 
            type="checkbox" 
            checked={isAktif} 
            onChange={(e) => setIsAktif(e.target.checked)}
            className="w-5 h-5 accent-rose-600"
          />
          Tampilkan ke Semua User
        </label>
        
        <button 
          onClick={handleSave} 
          disabled={isSaving}
          className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 rounded-xl text-sm font-bold shadow-sm transition disabled:opacity-50"
        >
          {isSaving ? 'Menyimpan...' : 'Simpan & Siarkan'}
        </button>
      </div>
    </div>
  );
}