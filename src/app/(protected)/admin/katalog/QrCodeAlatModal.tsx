'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download, X, Printer } from 'lucide-react';

interface QrCodeAlatModalProps {
  id: string;
  namaAlat: string;
  kategori?: string;
  lokasi?: string;
  statusOperasional?: string;
}

export default function QrCodeAlatModal({
  id,
  namaAlat,
  kategori,
  lokasi,
  statusOperasional
}: QrCodeAlatModalProps) {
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
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      const url = `${origin}/katalog/${id}`;
      setTargetUrl(url);

      QRCode.toDataURL(
        url,
        {
          width: 300,
          margin: 1,
          color: {
            dark: '#000000',
            light: '#FFFFFF',
          },
        },
        (err, generatedUrl) => {
          if (!err) setQrUrl(generatedUrl);
        }
      );
    }
  }, [isOpen, id]);

  // FUNGSI UNDUH KARTU PNG (TERMASUK KATEGORI & STATUS OPERASIONAL)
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

      // Hitung Pemotongan Baris Nama Alat
      const words = namaAlat.split(' ');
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

      // Kalkulasi Tinggi Canvas Dinamis
      const namaHeight = lines.length * 24;
      const kategoriHeight = kategori ? 18 : 0;
      const statusHeight = statusOperasional ? 20 : 0;
      const lokasiHeight = 22;
      const footerHeight = 20;
      const gapAntarElemen = 32;

      const totalHeight = padding + qrSize + namaHeight + kategoriHeight + statusHeight + lokasiHeight + footerHeight + gapAntarElemen;

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = width;
      canvas.height = totalHeight;

      // Card Background & Border
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, totalHeight);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, width - 16, totalHeight - 16);

      // Gambar QR Code
      const qrX = (width - qrSize) / 2;
      ctx.drawImage(img, qrX, padding, qrSize, qrSize);

      // Nama Alat
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.textAlign = 'center';

      lines.forEach((l) => {
        ctx.fillText(l.trim(), width / 2, currentY);
        currentY += 24;
      });

      // Kategori Alat
      if (kategori) {
        currentY += 2;
        ctx.fillStyle = '#64748B';
        ctx.font = '13px Arial, sans-serif';
        ctx.fillText(`Kategori: ${kategori}`, width / 2, currentY);
        currentY += 18;
      }

      // Status Operasional Alat
      if (statusOperasional) {
        currentY += 2;
        const isTersedia = statusOperasional === 'Tersedia';
        ctx.fillStyle = isTersedia ? '#16A34A' : '#D97706';
        ctx.font = 'bold 12px Arial, sans-serif';
        ctx.fillText(`Status: ${statusOperasional}`, width / 2, currentY);
        currentY += 18;
      }

      // Lokasi Alat
      currentY += 4;
      ctx.fillStyle = '#2563EB';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText(`📍 Lokasi: ${lokasi || 'Laboratorium Utama'}`, width / 2, currentY);

      // Footer
      currentY += 20;
      ctx.fillStyle = '#94A3B8';
      ctx.font = '10px Arial, sans-serif';
      ctx.fillText('Scan QR untuk detail & booking instrumen', width / 2, currentY);

      // Eksekusi Unduh
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `QRCode_${namaAlat.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
  };

  // FUNGSI CETAK QR (TERMASUK KATEGORI & STATUS OPERASIONAL)
  const handlePrint = () => {
    if (!qrUrl || !printFrameRef.current) return;

    const frame = printFrameRef.current;
    const frameDoc = frame.contentDocument || frame.contentWindow?.document;

    if (!frameDoc) return;

    const lokasiText = lokasi && lokasi.trim() !== '' ? lokasi : 'Laboratorium Utama';
    const statusText = statusOperasional || 'Tersedia';

    frameDoc.open();
    frameDoc.write(`
      <html>
        <head>
          <title>Cetak QR Code - ${namaAlat}</title>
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
            .status { 
              margin: 3px 0; 
              font-size: 11px; 
              font-weight: bold; 
              color: ${statusText === 'Tersedia' ? '#16A34A' : '#D97706'}; 
            }
            .lokasi { margin: 6px 0 6px 0; font-size: 12px; color: #2563EB; font-weight: bold; }
            .footer { font-size: 9px; color: #94A3B8; margin-top: 6px; border-t: 1px dashed #E2E8F0; padding-top: 4px; }
          </style>
        </head>
        <body>
          <div class="card">
            <img src="${qrUrl}" alt="QR Code" />
            <h3>${namaAlat}</h3>
            ${kategori ? `<p class="kategori">Kategori: \${kategori}</p>` : ''}
            <p class="status">Status: ${statusText}</p>
            <p class="lokasi">📍 Lokasi: ${lokasiText}</p>
            <p class="footer">Scan QR untuk detail & booking instrumen</p>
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
        className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 p-1.5 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1"
        title="Lihat / Cetak QR Code Alat"
      >
        <QrCode className="w-4 h-4 text-slate-600 dark:text-slate-300" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 relative text-center">
            
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                QR Code Alat
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">{namaAlat}</h4>
              {kategori && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Alat {kategori}</p>}
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1">
                📍 {lokasi || 'Laboratorium Utama'}
              </p>
              {statusOperasional && (
                <span className={`inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                  statusOperasional === 'Tersedia' 
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' 
                    : 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                }`}>
                  Status: {statusOperasional}
                </span>
              )}
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 inline-block mx-auto shadow-inner">
              {qrUrl ? (
                <img src={qrUrl} alt={`QR Code ${namaAlat}`} className="w-48 h-48 mx-auto" />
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
                className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Kartu PNG</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={!qrUrl}
                className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak QR</span>
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}