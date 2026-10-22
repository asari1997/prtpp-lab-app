// src/app/(protected)/dashboard/QrCodeBahanModal.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';

interface QrCodeBahanModalProps {
  id: string;
  namaBarang: string;
  kategori?: string;
  lokasiSimpan?: string;
  kategoriKepemilikan?: string;
  namaPemilik?: string;
}

export default function QrCodeBahanModal({
  id,
  namaBarang,
  kategori,
  lokasiSimpan,
  kategoriKepemilikan,
  namaPemilik,
}: QrCodeBahanModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [targetUrl, setTargetUrl] = useState<string>('');
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen && id) {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const url = `${origin}/dashboard/inventaris/${id}`;
      setTargetUrl(url);

      QRCode.toDataURL(
        url,
        {
          width: 300,
          margin: 1,
          color: { dark: '#000000', light: '#FFFFFF' },
        },
        (err, generatedUrl) => {
          if (!err) setQrUrl(generatedUrl);
        }
      );
    }
  }, [isOpen, id]);

  // Formatter Teks Kepemilikan
  const getLabelKepemilikan = () => {
    const kat = kategoriKepemilikan || 'Pribadi';
    if (namaPemilik && namaPemilik !== '-') {
      return `${kat} (${namaPemilik})`;
    }
    return kat;
  };

  const labelKepemilikan = getLabelKepemilikan();

  // UNDUH PNG KARTU
  const handleDownloadWithCard = () => {
    if (!qrUrl) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = qrUrl;

    img.onload = () => {
      const width = 360;
      const qrSize = 230;
      const padding = 20;

      let currentY = padding + qrSize + 22;

      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      if (!tempCtx) return;
      tempCtx.font = 'bold 18px Arial, sans-serif';

      const words = namaBarang.split(' ');
      const lines: string[] = [];
      let line = '';

      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        if (tempCtx.measureText(testLine).width > width - padding * 2 && n > 0) {
          lines.push(line);
          line = words[n] + ' ';
        } else {
          line = testLine;
        }
      }
      lines.push(line);

      const namaHeight = lines.length * 24;
      const kategoriHeight = kategori ? 18 : 0;
      const kepemilikanHeight = labelKepemilikan ? 18 : 0;
      const lokasiHeight = 22;
      const footerHeight = 20;
      const gapAntarElemen = 28;

      const totalHeight =
        padding + qrSize + namaHeight + kategoriHeight + kepemilikanHeight + lokasiHeight + footerHeight + gapAntarElemen;

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = width;
      canvas.height = totalHeight;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, totalHeight);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, width - 16, totalHeight - 16);

      const qrX = (width - qrSize) / 2;
      ctx.drawImage(img, qrX, padding, qrSize, qrSize);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.textAlign = 'center';

      lines.forEach((l) => {
        ctx.fillText(l.trim(), width / 2, currentY);
        currentY += 24;
      });

      if (kategori) {
        currentY += 2;
        ctx.fillStyle = '#64748B';
        ctx.font = '13px Arial, sans-serif';
        ctx.fillText(`Kategori: ${kategori}`, width / 2, currentY);
        currentY += 18;
      }

      if (labelKepemilikan) {
        currentY += 2;
        ctx.fillStyle = '#D97706';
        ctx.font = 'bold 12px Arial, sans-serif';
        ctx.fillText(`Milik: ${labelKepemilikan}`, width / 2, currentY);
        currentY += 18;
      }

      currentY += 4;
      ctx.fillStyle = '#2563EB';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText(`📍 Simpan: ${lokasiSimpan || 'Lab Utama'}`, width / 2, currentY);

      currentY += 20;
      ctx.fillStyle = '#94A3B8';
      ctx.font = '10px Arial, sans-serif';
      ctx.fillText('Scan QR untuk detail & riwayat stok bahan', width / 2, currentY);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `QRCode_Bahan_${namaBarang.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
  };

  // CETAK QR CODE
  const handlePrint = () => {
    if (!qrUrl || !printFrameRef.current) return;

    const frame = printFrameRef.current;
    const frameDoc = frame.contentDocument || frame.contentWindow?.document;

    if (!frameDoc) return;

    const lokasiText = lokasiSimpan && lokasiSimpan.trim() !== '' ? lokasiSimpan : 'Lab Utama';
    const kategoriText = kategori && kategori.trim() !== '' ? kategori : '-';

    frameDoc.open();
    frameDoc.write(`
      <html>
        <head>
          <title>Cetak QR Code - ${namaBarang}</title>
          <style>
            @page { size: auto; margin: 5mm; }
            body {
              font-family: Arial, sans-serif;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              margin: 0;
              padding: 10px;
              text-align: center;
            }
            .card {
              border: 2px solid #E2E8F0;
              padding: 16px;
              border-radius: 12px;
              width: 230px;
              background-color: #fff;
            }
            img { width: 180px; height: 180px; display: block; margin: 0 auto; }
            h3 { margin: 10px 0 4px 0; font-size: 14px; color: #0F172A; font-weight: bold; }
            .kategori { margin: 2px 0; font-size: 11px; color: #64748B; }
            .pemilik { margin: 3px 0; font-size: 11px; font-weight: bold; color: #D97706; }
            .lokasi { margin: 6px 0 6px 0; font-size: 12px; color: #2563EB; font-weight: bold; }
            .footer { font-size: 9px; color: #94A3B8; margin-top: 6px; border-t: 1px dashed #E2E8F0; padding-top: 4px; }
          </style>
        </head>
        <body>
          <div class="card">
            <img src="${qrUrl}" alt="QR Code" />
            <h3>${namaBarang}</h3>
            <p class="kategori">Kategori: ${kategoriText}</p>
            <p class="pemilik">Milik: ${labelKepemilikan}</p>
            <p class="lokasi">📍 Simpan: ${lokasiText}</p>
            <p class="footer">Scan QR untuk detail & riwayat stok bahan</p>
          </div>
        </body>
      </html>
    `);
    frameDoc.close();

    setTimeout(() => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    }, 250);
  };

  return (
    <>
      {isMounted && (
        <iframe
          ref={printFrameRef}
          style={{ position: 'absolute', width: '0px', height: '0px', border: 'none' }}
          title="Print QR Frame"
        />
      )}

      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-2.5 sm:p-2 bg-slate-100 dark:bg-slate-800 sm:bg-transparent dark:sm:bg-transparent sm:text-slate-400 dark:sm:text-slate-500 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 dark:hover:bg-emerald-500 hover:text-white dark:hover:text-white rounded-xl transition-all opacity-100 md:opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
        title="Lihat / Cetak QR Code Bahan"
      >
        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 relative text-center">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                  />
                </svg>
                QR Code Bahan Riset
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">{namaBarang}</h4>
              {kategori && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{kategori}</p>}
              <span className="inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                Milik: {labelKepemilikan}
              </span>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1">
                📍 {lokasiSimpan || 'Lab Utama'}
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 inline-block mx-auto shadow-inner">
              {qrUrl ? (
                <img src={qrUrl} alt={`QR Code ${namaBarang}`} className="w-48 h-48 mx-auto" />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">
                  Membuat QR...
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 break-all px-2">
              URL: <span className="underline">{targetUrl}</span>
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleDownloadWithCard}
                disabled={!qrUrl}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Unduh Kartu PNG</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={!qrUrl}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                <span>Cetak QR</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}