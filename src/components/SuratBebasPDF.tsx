// src/components/SuratBebasPDF.tsx
'use client';

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';

interface Props {
  idPengajuan: string;
  data: {
    nama: string;
    nim_nik: string;
    instansi: string;
    tanggal_selesai: string;
    nomor_surat?: string;
    jenjang_eksternal?: string;
    program_studi?: string;
    nama_host?: string;
    nip_host?: string;
    nama_kepala_lab?: string;
    nip_kepala_lab?: string;
  };
}

export default function SuratBebasPDF({ idPengajuan, data }: Props) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrImageUrl, setQrImageUrl] = useState<string>('');

  // Generasi QR Code berbasis URL Validasi Publik
  useEffect(() => {
    if (!idPengajuan) return;

    const origin = window.location.origin;
    const verifyUrl = `${origin}/verify/bebas-lab/${idPengajuan}`;

    QRCode.toDataURL(
      verifyUrl,
      {
        width: 180, // Menaikkan resolusi dasar QR Code agar tajam saat dicetak
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      },
      (err, url) => {
        if (!err) setQrImageUrl(url);
        else console.error('Gagal men-generate QR Code:', err);
      }
    );
  }, [idPengajuan]);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = document.getElementById('surat-area');
      
      const opt = {
        margin: [0.2, 0.5, 0.5, 0.5],
        filename: `Surat_Bebas_Lab_${data.nama.replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 1 },
        // KEMBALIKAN KE SETTINGAN RESOLUSI TINGGI (Scale 4 & anti-aliasing diaktifkan)
        html2canvas: { 
          scale: 4, 
          useCORS: true, 
          logging: false,
          letterRendering: true,
          allowTaint: true
        }, 
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error("Gagal membuat PDF:", error);
      alert("Terjadi kesalahan saat membuat PDF.");
    } finally {
      setIsGenerating(false);
    }
  };

  const getAutoNomorSurat = (nomorUrut?: string) => {
    const currentDate = new Date(); 
    const year = currentDate.getFullYear();
    const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const currentRomanMonth = romanMonths[currentDate.getMonth()];
    
    if (nomorUrut && nomorUrut.includes('/')) return nomorUrut;
    if (nomorUrut) return `${nomorUrut}/ORPPLABGK/BEBASLAB/${currentRomanMonth}/${year}`;
    return `.../ORPPLABGK/BEBASLAB/${currentRomanMonth}/${year}`;
  };

  const nomorSuratFinal = getAutoNomorSurat(data.nomor_surat);

  return (
    <div>
      <button 
        onClick={handleDownload}
        disabled={isGenerating || !qrImageUrl}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition shadow-md flex justify-center items-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {isGenerating ? 'Memproses PDF...' : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Unduh Surat Bebas Lab (PDF)
          </>
        )}
      </button>

      {/* AREA RENDER PDF (Tetap dipertahankan ukuran aslinya agar html2canvas tidak pecah) */}
      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
        <div 
          id="surat-area" 
          style={{ 
            width: '720px', // Dikembalikan ke 800px sesuai settingan awal yang terbukti pas dengan scale tinggi
            padding: '20px 30px', 
            backgroundColor: '#FFFFFF', 
            color: '#000000',
            fontFamily: '"Times New Roman", Times, serif',
            lineHeight: '1.35' 
          }}
        >
          
          {/* KOP SURAT BERLOGO */}
          <div style={{ display: 'flex', alignItems: 'center', borderBottom: '3px solid #000', paddingBottom: '10px', marginBottom: '25px' }}>
            <img 
              src="https://i.ibb.co.com/9HXZwHbz/brin-191x256.png" 
              alt="Logo BRIN" 
              crossOrigin="anonymous" 
              style={{ width: '50px', height: 'auto', marginRight: '20px' }} 
            />
            <div style={{ flex: 1, textAlign: 'center', paddingRight: '95px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                Badan Riset dan Inovasi Nasional
              </h2>
              <h3 style={{ fontSize: '16px', fontWeight: 'bold', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                Pusat Riset Teknologi dan Proses Pangan
              </h3>
              <p style={{ fontSize: '11px', margin: 0 }}>
                Jalan Jogja-Wonosari Km.31,5, Gading, Playen, Gunungkidul, Daerah Istimewa Yogyakarta
              </p>
              <p style={{ fontSize: '11px', margin: 0 }}>
                Email: prtpp@brin.go.id. Telepon: 0274-392570 atau +6281119333622.
              </p>
            </div>
          </div>

          {/* JUDUL SURAT */}
          <div style={{ textAlign: 'center', marginBottom: '35px' }}>
            <h1 style={{ fontSize: '16px', fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 5px 0', textTransform: 'uppercase' }}>
              Surat Keterangan Bebas Laboratorium
            </h1>
            <p style={{ fontSize: '14px', margin: 0 }}>
              Nomor: {nomorSuratFinal}
            </p>
          </div>

          {/* ISI SURAT */}
          <div style={{ fontSize: '15px', textAlign: 'justify' }}>
            <p style={{ marginBottom: '15px' }}>
              Kepala Laboratorium Pusat Riset Teknologi dan Proses Pangan (PRTPP) Badan Riset dan Inovasi Nasional, dengan ini menerangkan bahwa:
            </p>
            
            <table style={{ width: '95%', margin: '0 auto 20px auto', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ width: '30%', padding: '6px 0', fontWeight: 'bold' }}>Nama Lengkap</td>
                  <td style={{ width: '3%', padding: '6px 0' }}>:</td>
                  <td style={{ width: '67%', padding: '6px 0' }}>{data.nama}</td>
                </tr>
                <tr>
                  <td style={{ width: '30%', padding: '6px 0', fontWeight: 'bold' }}>NIM/NIK</td>
                  <td style={{ width: '3%', padding: '6px 0' }}>:</td>
                  <td style={{ width: '67%', padding: '6px 0' }}>{data.nim_nik}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', fontWeight: 'bold' }}>Instansi/Perguruan Tinggi</td>
                  <td style={{ padding: '6px 0' }}>:</td>
                  <td style={{ padding: '6px 0' }}>{data.instansi}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', fontWeight: 'bold' }}>Fakultas/Program Studi</td>
                  <td style={{ padding: '6px 0' }}>:</td>
                  <td style={{ padding: '6px 0' }}>{data.program_studi || 'Kimia'}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', fontWeight: 'bold' }}>Jenjang Pendidikan</td>
                  <td style={{ padding: '6px 0' }}>:</td>
                  <td style={{ padding: '6px 0' }}>{data.jenjang_eksternal}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 0', fontWeight: 'bold' }}>Tanggal Selesai Riset</td>
                  <td style={{ padding: '6px 0' }}>:</td>
                  <td style={{ padding: '6px 0' }}>{new Date(data.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                </tr>
              </tbody>
            </table>

            <p style={{ marginBottom: '15px' }}>
              Berdasarkan hasil pengecekan administrasi dan fasilitas laboratorium, nama tersebut di atas dinyatakan <strong>telah menyelesaikan</strong> seluruh rangkaian kegiatan perisetan dan telah memenuhi kewajiban administrasi laboratorium, yang meliputi:
            </p>

            <ol style={{ paddingLeft: '25px', margin: '0 0 20px 0', lineHeight: '1.7' }}>
              <li>Telah membersihkan area kerja dan lemari asam.</li>
              <li>Telah mengembalikan seluruh peralatan ukur dan instrumen laboratorium dalam keadaan baik.</li>
              <li>Telah menangani dan membuang limbah sisa perisetan sesuai standar Keselamatan dan Kesehatan Kerja (K3) PRTPP.</li>
              <li>Telah menyerahkan salinan data perisetan dan <i>logbook</i> kepada pihak laboratorium.</li>
            </ol>

            <p style={{ marginTop: '15px' }}>
              Demikian Surat Keterangan Bebas Laboratorium ini diterbitkan untuk dapat dipergunakan sebagaimana mestinya sebagai syarat kelulusan administrasi atau yudisium.
            </p>
          </div>

          {/* AREA TANDA TANGAN & QR CODE (Disejajarkan horizontal secara proporsional) */}
          <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            
            {/* SISI KIRI: Tanda Tangan Host/Pembimbing */}
            <div style={{ width: '220px', textAlign: 'center' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '15px' }}>Mengetahui,</p>
              <p style={{ margin: '0 0 5px 0', fontSize: '15px' }}>Host / Pembimbing</p>
              <br />
              <img 
                src="https://i.ibb.co.com/DD6yy5zk/tte-BRIN.png" 
                alt="Tanda Tangan Kepala Lab"
                crossOrigin="anonymous"
                style={{ width: '140px', height: 'auto', margin: '4px auto' }}
              />              
              <p style={{ margin: 0, fontWeight: 'bold', fontSize: '15px' }}>
                {/* Asumsi nama host ada di data, atau sediakan placeholder */}
                {data.nama_host || "(Nama Host)"}
              </p>
              <p style={{ margin: 0, fontSize: '14px' }}>
                NIP. {data.nip_host || ".........................."}
              </p>
            </div>

            {/* TENGAH: QR Code Validasi */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              {qrImageUrl && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <img 
                    src={qrImageUrl} 
                    alt="QR Code Verifikasi" 
                    style={{ width: '85px', height: '85px', border: '1px solid #CBD5E1', padding: '2px' }} 
                  />
                  <span style={{ fontSize: '8px', color: '#475569', marginTop: '4px', fontStyle: 'italic', fontWeight: 'bold', fontFamily: 'sans-serif' }}>
                    Verifikasi Digital
                  </span>
                </div>
              )}
            </div>

            {/* SISI KANAN: Blok TTE Pejabat */}
            <div style={{ width: '300px', textAlign: 'center' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '15px' }}>
                Gunungkidul, {new Date(data.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <p style={{ margin: '5px 0', fontSize: '15px' }}>Kepala Laboratorium Proses Pangan Gunungkidul,</p>
              <br />
              <img 
                src="https://i.ibb.co.com/DD6yy5zk/tte-BRIN.png" 
                alt="Tanda Tangan Kepala Lab"
                crossOrigin="anonymous"
                style={{ width: '140px', height: 'auto', margin: '4px auto' }}
              />

              {/* PERUBAHAN DI SINI: Memanggil data props dengan cadangan teks jika master data kosong */}
              <p style={{ margin: 0, fontWeight: 'bold', fontSize: '15px' }}>
                {data.nama_kepala_lab || "Khoirun Nisa, S.Si., M.Sc., Ph.D."}
              </p>
              <p style={{ margin: 0, fontSize: '14px' }}>
                NIP. {data.nip_kepala_lab || "19790714 200212 2 002"}
              </p>
            </div>

          </div>
          
        </div>
      </div>
    </div>
  );
}