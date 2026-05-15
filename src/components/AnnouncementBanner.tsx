'use client';

import { useState, useEffect } from 'react';

export default function AnnouncementBanner({ pesan }: { pesan: string }) {
  const [isVisible, setIsVisible] = useState(false); // Default false agar tidak flicker

  useEffect(() => {
    // Ambil pesan yang terakhir kali ditutup oleh user
    const lastDismissedPesan = sessionStorage.getItem('lastDismissedPesan');
    
    // Jika pesan saat ini berbeda dengan yang pernah ditutup, atau belum pernah tutup sama sekali
    if (lastDismissedPesan !== pesan) {
      setIsVisible(true);
    }
  }, [pesan]);

  const handleClose = () => {
    setIsVisible(false);
    // Simpan teks pesan yang ditutup ke storage
    sessionStorage.setItem('lastDismissedPesan', pesan);
  };

  if (!isVisible) return null;

  return (
    <div className="bg-rose-600 text-white py-2.5 px-10 text-sm font-bold shadow-md flex justify-center items-center relative z-[60]">
      <div className="text-center">
        <span className="animate-pulse mr-2">🚨 INFO:</span>
        {pesan}
      </div>
      
      <button 
        onClick={handleClose} 
        className="absolute right-4 top-1/2 -translate-y-1/2 hover:text-rose-200 transition-colors p-1"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
  );
}