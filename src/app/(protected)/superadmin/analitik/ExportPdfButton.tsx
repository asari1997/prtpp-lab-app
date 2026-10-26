// src/app/(protected)/superadmin/analitik/ExportPdfButton.tsx
'use client';

import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileText, Loader2, Calendar, X } from 'lucide-react';

interface ExportPdfButtonProps {
  period?: string;
}

export default function ExportPdfButton({ period = '30d' }: ExportPdfButtonProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [mode, setMode] = useState<'preset' | 'monthly' | 'custom_range'>('preset');
  const [presetPeriod, setPresetPeriod] = useState<string>(period);
  const [selectedMonth, setSelectedMonth] = useState<string>('1');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    setIsMounted(true);
    setPresetPeriod(period);
    const now = new Date();
    setSelectedMonth(String(now.getMonth() + 1));
    setSelectedYear(String(now.getFullYear()));
  }, [period]);

  const loadImageAsBase64 = (url: string): Promise<{ base64: string; width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve({
            base64: canvas.toDataURL('image/png'),
            width: img.width,
            height: img.height
          });
        } else {
          reject(new Error('Gagal memuat canvas'));
        }
      };
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('mode', mode);

      if (mode === 'preset') params.append('period', presetPeriod);
      else if (mode === 'monthly') {
        params.append('month', selectedMonth);
        params.append('year', selectedYear);
      } else if (mode === 'custom_range') {
        if (!startDate || !endDate) {
          alert('Harap pilih Tanggal Mulai dan Tanggal Selesai.');
          setLoading(false);
          return;
        }
        params.append('startDate', startDate);
        params.append('endDate', endDate);
      }

      const [res, tteImageData] = await Promise.all([
        fetch(`/api/superadmin/analitik/pdf-data?${params.toString()}`),
        loadImageAsBase64('https://i.ibb.co.com/DD6yy5zk/tte-BRIN.png').catch(() => null)
      ]);

      const json = await res.json();
      if (!json.success) throw new Error(json.message);

      const { periodLabel, locationsData, totalHariKerja, namaKepalaLab, nipKepalaLab } = json;

      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

      // HEADER LAPORAN UTAMA
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('LAPORAN PEMANFAATAN FASILITAS LABORATORIUM', 105, 15, { align: 'center' });
      doc.setFontSize(10);
      doc.text('PUSAT RISET TEKNOLOGI DAN PROSES PANGAN (PRTPP) - BRIN', 105, 21, { align: 'center' });
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(`Periode Laporan: ${periodLabel} (${totalHariKerja} Hari Kerja)`, 105, 26, { align: 'center' });
      doc.text(`Kapasitas Dihitung Khusus Peralatan Berstatus 'Tersedia' (7,5 Jam / Hari Kerja)`, 105, 30, { align: 'center' });
      doc.setLineWidth(0.5);
      doc.line(14, 33, 196, 33);

      let currentY = 38;

      // RINGKASAN REKAPITULASI PER LOKASI
      locationsData.forEach((loc: any, idx: number) => {
        if (currentY > 220) {
          doc.addPage();
          currentY = 15;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        const detailStatus = `(${loc.jumlah_alat} Total Alat: ${loc.status_tersedia} Tersedia, ${loc.status_perbaikan} Perbaikan, ${loc.status_rusak} Rusak)`;
        doc.text(`${idx + 1}. ${loc.nama_lokasi} ${detailStatus}`, 14, currentY);
        currentY += 3.5;

        autoTable(doc, {
          startY: currentY,
          head: [['Indikator Pemakaian', 'Kapasitas Maksimal (Alat Tersedia)', 'Realisasi Penggunaan']],
          body: [
            ['Jumlah Jam Penggunaan', `${loc.kapasitas_jam_max.toLocaleString('id-ID')} Jam`, `${loc.realisasi_jam.toLocaleString('id-ID')} Jam`],
            ['Jumlah Kelompok Riset Pengguna', `${loc.total_kelris_terdaftar} Kelris Terdaftar`, `${loc.kelris_aktif_list.length} Kelris Aktif`]
          ],
          theme: 'grid',
          headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
          bodyStyles: { fontSize: 8 },
          margin: { left: 14, right: 14 },
        });

        // @ts-ignore
        currentY = doc.lastAutoTable.finalY + 3.5;

        if (loc.kelris_aktif_list.length > 0) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7.5);
          const rawText = `* Kelris Pengguna: ${loc.kelris_aktif_list.join(', ')}`;
          const splitLines = doc.splitTextToSize(rawText, 180);
          doc.text(splitLines, 16, currentY);
          currentY += (splitLines.length * 3.5) + 3;
        } else {
          currentY += 2;
        }
      });

      // TANDA TANGAN KEPALA LAB
      if (currentY > 220) {
        doc.addPage();
        currentY = 20;
      }
      currentY += 5;

      const tglCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(`Yogyakarta, ${tglCetak}`, 135, currentY);
      doc.text('Koordinator / Kepala Laboratorium', 135, currentY + 4);

      let nextY = currentY + 7;

      if (tteImageData) {
        const targetWidthMM = 40;
        const aspectRatio = tteImageData.height / tteImageData.width;
        const targetHeightMM = targetWidthMM * aspectRatio;

        doc.addImage(tteImageData.base64, 'PNG', 135, nextY, targetWidthMM, targetHeightMM);
        nextY += targetHeightMM + 3;
      } else {
        nextY += 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.text(namaKepalaLab, 135, nextY);
      doc.setFont('helvetica', 'normal');
      doc.text(`NIP. ${nipKepalaLab}`, 135, nextY + 4);

      // SEKSI LAMPIRAN: DETAIL PERALATAN
      if (locationsData.some((loc: any) => loc.daftar_alat_detailed?.length > 0)) {
        doc.addPage();
        currentY = 15;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('LAMPIRAN: RINCIAN UTILISASI PERALATAN LABORATORIUM', 14, currentY);
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'normal');
        doc.text(`Rincian kapasitas, waktu pemesanan (booking), realisasi penggunaan, dan tingkat pemanfaatan instrumen.`, 14, currentY + 4.5);
        
        // RINCIAN PARAMETER PENENTUAN STATUS UTILISASI
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'italic');
        const paramText = `* Parameter Status Utilisasi: Ekstrem (> 100% dari Kapasitas Max), Optimal (50% – 100%), Rendah (< 50%), Perbaikan (Dalam Pemeliharaan), Rusak (Tidak Dapat Digunakan).`;
        const splitParam = doc.splitTextToSize(paramText, 180);
        doc.text(splitParam, 14, currentY + 8.5);

        currentY += 8.5 + (splitParam.length * 3) + 2;

        locationsData.forEach((loc: any) => {
          if (!loc.daftar_alat_detailed || loc.daftar_alat_detailed.length === 0) return;

          if (currentY > 230) {
            doc.addPage();
            currentY = 15;
          }

          // HITUNG RINGKASAN STATUS OPTIMALISASI PER LAB
          let totalEkstrem = 0;
          let totalOptimal = 0;
          let totalRendah = 0;
          let totalPerbaikan = 0;
          let totalRusak = 0;

          loc.daftar_alat_detailed.forEach((alat: any) => {
            const ket = (alat.keterangan_utilisasi || '').toLowerCase();
            const status = (alat.status_alat || '').toLowerCase();

            if (status.includes('perbaikan')) totalPerbaikan++;
            else if (status.includes('rusak')) totalRusak++;
            else if (ket.includes('ekstrem')) totalEkstrem++;
            else if (ket.includes('optimal')) totalOptimal++;
            else totalRendah++;
          });

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.text(`• Lokasi: ${loc.nama_lokasi}`, 14, currentY);
          currentY += 4;

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.text(`Ringkasan Utilisasi: ${totalEkstrem} Ekstrem, ${totalOptimal} Optimal, ${totalRendah} Rendah, ${totalPerbaikan} Perbaikan, ${totalRusak} Rusak`, 16, currentY);
          currentY += 3.5;

          // PENGURUTAN ALAT: EKSTREM -> OPTIMAL -> RENDAH -> PERBAIKAN -> RUSAK
          const statusPriority: Record<string, number> = {
            'ekstrem': 1,
            'optimal': 2,
            'rendah': 3,
            'perbaikan': 4,
            'rusak': 5
          };

          const sortedAlatList = [...loc.daftar_alat_detailed].sort((a: any, b: any) => {
            const getRank = (item: any) => {
              const status = (item.status_alat || '').toLowerCase();
              const ket = (item.keterangan_utilisasi || '').toLowerCase();
              if (status.includes('perbaikan')) return statusPriority['perbaikan'];
              if (status.includes('rusak')) return statusPriority['rusak'];
              if (ket.includes('ekstrem')) return statusPriority['ekstrem'];
              if (ket.includes('optimal')) return statusPriority['optimal'];
              return statusPriority['rendah'];
            };

            return getRank(a) - getRank(b);
          });

          const tableBody = sortedAlatList.map((alat: any, i: number) => [
            i + 1,
            alat.nama_alat,
            alat.status_alat,
            `${alat.kapasitas_max_jam} Jam`,
            `${alat.total_jam_booking} Jam`,
            `${alat.total_jam_realisasi} Jam`,
            alat.keterangan_utilisasi
          ]);

          autoTable(doc, {
            startY: currentY,
            head: [['No', 'Nama Peralatan', 'Status', 'Kapasitas Max', 'Total Booking', 'Realisasi', 'Tingkat Utilisasi']],
            body: tableBody,
            theme: 'striped',
            headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 7.5, fontStyle: 'bold' },
            bodyStyles: { fontSize: 7 },
            columnStyles: {
              0: { cellWidth: 8 },
              1: { cellWidth: 55 },
              2: { cellWidth: 22 },
              3: { cellWidth: 24 },
              4: { cellWidth: 24 },
              5: { cellWidth: 22 },
              6: { cellWidth: 27, fontStyle: 'bold' }
            },
            margin: { left: 14, right: 14 },
          });

          // @ts-ignore
          currentY = doc.lastAutoTable.finalY + 6;
        });
      }

      doc.save(`Laporan_Pemanfaatan_Lab_${periodLabel.replace(/[\s\/,]/g, '_')}.pdf`);
      setShowModal(false);
    } catch (err: any) {
      console.error(err);
      alert(`Gagal membuat PDF: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const buttonClassName = "px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0";

  if (!isMounted) {
    return (
      <button
        suppressHydrationWarning
        className={buttonClassName}
      >
        <FileText className="w-4 h-4" />
        <span>Cetak PDF Laporan Lab</span>
      </button>
    );
  }

  return (
    <>
      <button
        suppressHydrationWarning
        onClick={() => setShowModal(true)}
        className={buttonClassName}
      >
        <FileText className="w-4 h-4" />
        <span>Cetak PDF Laporan Lab</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-xl space-y-5 relative">
            
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-extrabold text-sm">
                <Calendar className="w-4 h-4" />
                <h3>Pilih Periode Laporan Lab</h3>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-[11px] font-bold">
              <button
                onClick={() => setMode('preset')}
                className={`py-1.5 rounded-lg transition-all ${
                  mode === 'preset' ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-300 shadow-sm' : 'text-slate-500'
                }`}
              >
                Preset Cepat
              </button>
              <button
                onClick={() => setMode('monthly')}
                className={`py-1.5 rounded-lg transition-all ${
                  mode === 'monthly' ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-300 shadow-sm' : 'text-slate-500'
                }`}
              >
                Bulan & Tahun
              </button>
              <button
                onClick={() => setMode('custom_range')}
                className={`py-1.5 rounded-lg transition-all ${
                  mode === 'custom_range' ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-300 shadow-sm' : 'text-slate-500'
                }`}
              >
                Kustom Tanggal
              </button>
            </div>

            <div className="space-y-4 pt-1">
              {mode === 'preset' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    Pilih Rentang Waktu Baku:
                  </label>
                  <select
                    value={presetPeriod}
                    onChange={(e) => setPresetPeriod(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="7d">7 Hari Terakhir</option>
                    <option value="30d">30 Hari Terakhir</option>
                    <option value="this_month">Bulan Ini Berjalan</option>
                    <option value="this_year">Tahun Ini Berjalan (YTD)</option>
                  </select>
                </div>
              )}

              {mode === 'monthly' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    Pilih Bulan & Tahun Spesifik:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={String(i + 1)}>
                          {new Date(0, i).toLocaleString('id-ID', { month: 'long' })}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      placeholder="Tahun (2026)"
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              )}

              {mode === 'custom_range' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Tanggal Mulai:
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Tanggal Selesai:
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 font-bold text-xs transition"
              >
                Batal
              </button>
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                <span>{loading ? 'Memproses PDF...' : 'Generate PDF'}</span>
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}