// src/components/SuratBebasPDF.tsx
'use client';

import React, { useState } from 'react';

interface Props {
  data: {
    nama: string;
    instansi: string;
    tanggal_selesai: string;
    nomor_surat?: string;
    jenjang_eksternal?: string;
    program_studi?: string;
  };
}

export default function SuratBebasPDF({ data }: Props) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = document.getElementById('surat-area');
      
      const opt = {
        margin: 0.5, // Margin 0.5 inch (sekitar 1.27 cm)
        filename: `Surat_Bebas_Lab_${data.nama.replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 1 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true }, 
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

  // Logika Auto-Generate Nomor Surat
  const getAutoNomorSurat = (nomorUrut?: string) => {
    // Gunakan tanggal saat surat di-generate (atau bisa diganti data.tanggal_selesai jika perlu)
    const currentDate = new Date(); 
    const year = currentDate.getFullYear();
    
    // Array konversi bulan (0-11) ke format Romawi
    const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const currentRomanMonth = romanMonths[currentDate.getMonth()];
    
    // Skenario 1: Jika DB sudah mengirim format utuh (misal "112/PRTPP/LAB/V/2026")
    if (nomorUrut && nomorUrut.includes('/')) {
      return nomorUrut;
    }
    
    // Skenario 2: Jika DB hanya mengirim nomor urut/ID saja (misal "112")
    if (nomorUrut) {
      return `${nomorUrut}/PRTPP/LAB/${currentRomanMonth}/${year}`;
    }
    
    // Skenario 3: Fallback jika belum ada nomor urut dari DB (muncul titik-titik untuk ruang kosong)
    return `.../PRTPP/LAB/${currentRomanMonth}/${year}`;
  };

  const nomorSuratFinal = getAutoNomorSurat(data.nomor_surat);

  return (
    <div>
      <button 
        onClick={handleDownload}
        disabled={isGenerating}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition shadow-md flex justify-center items-center gap-2 disabled:opacity-50"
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

      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
        <div 
          id="surat-area" 
          style={{ 
            width: '720px', // PERBAIKAN: Diubah dari 800px ke 720px agar pas di A4
            padding: '20px 30px', // PERBAIKAN: Padding sedikit dikurangi untuk menghemat ruang vertikal
            backgroundColor: '#FFFFFF', 
            color: '#000000',
            fontFamily: '"Times New Roman", Times, serif',
            lineHeight: '1.4' // PERBAIKAN: Spasi baris sedikit dirapatkan
          }}
        >
          
          {/* KOP SURAT BERLOGO */}
          <div style={{ display: 'flex', alignItems: 'center', borderBottom: '3px solid #000', paddingBottom: '10px', marginBottom: '25px' }}>
            <img 
              src="https://i.ibb.co.com/9HXZwHbz/brin-191x256.png" 
              alt="Logo BRIN" 
              crossOrigin="anonymous" 
              style={{ width: '60px', height: 'auto', marginRight: '20px' }} 
            />
            <div style={{ flex: 1, textAlign: 'center', paddingRight: '85px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                Badan Riset dan Inovasi Nasional
              </h2>
              <h3 style={{ fontSize: '16px', fontWeight: 'bold', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                Pusat Riset Teknologi dan Proses Pangan
              </h3>
              <p style={{ fontSize: '13px', margin: 0 }}>
                Jalan Jogja-Wonosari Km.31,5, Gading, Playen, Gunungkidul, Daerah Istimewa Yogyakarta
              </p>
              <p style={{ fontSize: '13px', margin: 0 }}>
                Email: prtpp@brin.go.id. Telepon: 0274-392570 atau +6281119333622.
              </p>
            </div>
          </div>

          {/* JUDUL SURAT */}
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h1 style={{ fontSize: '18px', fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 5px 0', textTransform: 'uppercase' }}>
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
            
            <table style={{ width: '90%', margin: '0 auto 15px auto', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ width: '32%', padding: '4px 0', fontWeight: 'bold' }}>Nama Lengkap</td>
                  <td style={{ width: '3%', padding: '4px 0' }}>:</td>
                  <td style={{ width: '65%', padding: '4px 0' }}>{data.nama}</td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', fontWeight: 'bold' }}>Instansi/Perguruan Tinggi</td>
                  <td style={{ padding: '4px 0' }}>:</td>
                  <td style={{ padding: '4px 0' }}>{data.instansi}</td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', fontWeight: 'bold' }}>Fakultas/Program Studi</td>
                  <td style={{ padding: '4px 0' }}>:</td>
                  <td style={{ padding: '4px 0' }}>{data.program_studi || 'Kimia'}</td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', fontWeight: 'bold' }}>Jenjang Pendidikan</td>
                  <td style={{ padding: '4px 0' }}>:</td>
                  <td style={{ padding: '4px 0' }}>{data.jenjang_eksternal}</td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', fontWeight: 'bold' }}>Tanggal Selesai Riset</td>
                  <td style={{ padding: '4px 0' }}>:</td>
                  <td style={{ padding: '4px 0' }}>{new Date(data.tanggal_selesai).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                </tr>
              </tbody>
            </table>

            <p style={{ marginBottom: '10px' }}>
              Berdasarkan hasil pengecekan administrasi dan fasilitas laboratorium, nama tersebut di atas dinyatakan <strong>telah menyelesaikan</strong> seluruh rangkaian kegiatan penelitian dan telah memenuhi kewajiban administrasi laboratorium, yang meliputi:
            </p>

            <ol style={{ paddingLeft: '25px', margin: '0 0 15px 0', lineHeight: '1.6' }}>
              <li>Telah membersihkan area kerja dan lemari asam.</li>
              <li>Telah mengembalikan seluruh peralatan ukur dan instrumen laboratorium dalam keadaan baik.</li>
              <li>Telah menangani dan membuang limbah sisa penelitian sesuai standar Keselamatan dan Kesehatan Kerja (K3) PRTPP.</li>
              <li>Telah menyerahkan salinan data penelitian (<i>logbook</i>) kepada pihak laboratorium.</li>
            </ol>

            <p>
              Demikian Surat Keterangan Bebas Laboratorium ini diterbitkan untuk dapat dipergunakan sebagaimana mestinya sebagai syarat kelulusan administrasi atau yudisium.
            </p>
          </div>

          {/* TANDA TANGAN */}
          <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: '280px', textAlign: 'center' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '15px' }}>
                Gunungkidul, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              
              {/* PERBAIKAN: Margin bawah dihapus agar gambar TTE naik */}
              <p style={{ margin: '5px 5px 5px 5px', fontSize: '15px' }}>Kepala Laboratorium PRTPP,</p>
              <br />

              <img 
                src="https://i.ibb.co.com/DD6yy5zk/tte-BRIN.png" 
                alt="Tanda Tangan Kepala Lab"
                crossOrigin="anonymous"
                style={{ width: '150px', height: 'auto', margin: '5px auto' }}
              />

              <p style={{ margin: 0, fontWeight: 'bold', textDecoration: 'underline', fontSize: '15px' }}>
                Dr. Eng. Admin PRTPP Lab, M.Sc.
              </p>
              <p style={{ margin: 0, fontSize: '14px' }}>NIP. 19801231 200501 1 001</p>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}