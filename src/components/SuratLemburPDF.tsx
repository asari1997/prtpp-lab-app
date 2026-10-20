'use client';

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';

interface Props {
  idPengajuan: string;
  data: {
    nama_pemohon: string;
    nip_pemohon?: string;
    no_hp_pemohon?: string;
    tipe_user?: string;
    satuan_kerja?: string;
    judul_penelitian?: string;
    tanggal_lembur: string;
    waktu_mulai: string;
    waktu_selesai: string;
    tujuan_lembur: string;
    nomor_surat?: string;
    daftar_mahasiswa?: { nama: string; nim: string; no_hp: string }[];
    daftar_pendamping?: { nama: string; nip: string; no_hp: string }[];
    daftar_lab?: string[];
    nama_manajer_lab?: string;
    nip_manajer_lab?: string;
    nama_petugas_keamanan?: string;
  };
}

const getAutoNomorSuratLembur = (nomorUrut?: string | number, tanggalLembur?: string) => {
  // Ambil tanggal pengajuan lembur untuk Bulan Romawi & Tahun
  const targetDate = tanggalLembur ? new Date(tanggalLembur) : new Date();
  
  const year = targetDate.getFullYear();
  const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const currentRomanMonth = romanMonths[targetDate.getMonth()];

  // Jika nomorUrut sudah dalam format lengkap dari DB (misal "02/PRTPP/LEMBUR/IX/2026")
  if (typeof nomorUrut === 'string' && nomorUrut.includes('/')) {
    return nomorUrut;
  }

  // Jika nomorUrut berisi angka (misal: 2, "2", atau 12)
  if (nomorUrut !== undefined && nomorUrut !== null && nomorUrut !== '' && nomorUrut !== 0) {
    // String(nomorUrut).padStart(2, '0') mengubah 2 menjadi "02"
    const formattedNum = String(nomorUrut).padStart(2, '0');
    return `${formattedNum}/ORPPLABGK/LEMBUR/${currentRomanMonth}/${year}`;
  }

  // Default jika belum ada nomor urut di DB
  return `01/ORPPLABGK/LEMBUR/${currentRomanMonth}/${year}`;
};

export default function SuratLemburPDF({ idPengajuan, data }: Props) {
  // Cek apakah pemohon merupakan user eksternal
  const isEksternal = data.tipe_user?.toLowerCase().includes('eksternal');
  const labelIdentitas = isEksternal ? 'NIM / NIK' : 'NIP';

  const nomorSuratFinal = getAutoNomorSuratLembur(data.nomor_surat);

  const [isGenerating, setIsGenerating] = useState(false);
  const [qrImageUrl, setQrImageUrl] = useState<string>('');

  useEffect(() => {
    if (!idPengajuan) return;
    const origin = window.location.origin;
    const verifyUrl = `${origin}/verify/lembur/${idPengajuan}`;

    QRCode.toDataURL(
      verifyUrl,
      { width: 160, margin: 1, color: { dark: '#000000', light: '#FFFFFF' } },
      (err, url) => {
        if (!err) setQrImageUrl(url);
      }
    );
  }, [idPengajuan]);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = document.getElementById('surat-f-brin-02-02');

      const opt = {
        margin: [0.2, 0.4, 0.4, 0.4],
        filename: `F-BRIN-02-02_Lembur_${data.nama_pemohon.replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 1 },
        html2canvas: { scale: 4, useCORS: true, logging: false },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error('Gagal cetak PDF:', error);
      alert('Terjadi kesalahan saat memproses PDF.');
    } finally {
      setIsGenerating(false);
    }
  };


  return (
  <div>
      {/* TOMBOL UNDUH MINIMALIS & SIMPEL */}
      <button 
        onClick={handleDownload} 
        disabled={isGenerating || !qrImageUrl} 
        title="Unduh Surat Lembur PDF (F-BRIN-02-02)"
        className="inline-flex items-center gap-1.5 bg-blue-600/10 hover:bg-blue-600 text-blue-600 hover:text-white dark:bg-blue-500/20 dark:hover:bg-blue-600 dark:text-blue-400 dark:hover:text-white font-semibold py-1.5 px-2.5 rounded-lg text-xs transition-all duration-200 border border-blue-500/20 active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
      >
        <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span>{isGenerating ? 'Memproses...' : 'Unduh PDF'}</span>
      </button>

      {/* TEMPLATE DOKUMEN F-BRIN-02-02 */}
      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
        <div id="surat-f-brin-02-02" style={{ width: '730px', padding: '20px 25px', backgroundColor: '#FFFFFF', color: '#000000', fontFamily: 'Arial, sans-serif', fontSize: '11px', lineHeight: '1.4' }}>
          
          {/* HEADER DOKUMEN */}
          <div 
            style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', // Center vertikal logo, teks, dan box kanan
              borderBottom: '2.5px solid #000', 
              paddingBottom: '8px', 
              marginBottom: '16px' 
            }}
          >
            {/* SISI KIRI: LOGO & NAMA INSTANSI */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {/* Logo diperkecil & proporsional */}
              <img 
                src="https://i.ibb.co.com/9HXZwHbz/brin-191x256.png" 
                alt="Logo BRIN" 
                crossOrigin="anonymous" 
                style={{ height: '38px', width: 'auto', display: 'block' }} 
              />
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <h2 style={{ fontSize: '14px', fontWeight: 'bold', margin: 0, lineHeight: '0.8', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  BADAN RISET DAN INOVASI NASIONAL
                </h2>
                <h3 style={{ fontSize: '9px', fontWeight: 'bold', margin: 0, lineHeight: '2.8', textTransform: 'uppercase', letterSpacing: '0.2px' }}>
                  LABORATORIUM ORGANISASI RISET PERTANIAN DAN PANGAN GUNUNGKIDUL
                </h3>
              </div>
            </div>

            {/* SISI KANAN: BOX KODE FORMULIR (CENTER VERTIKAL & HORIZONTAL) */}
            <div 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                border: '1px solid #000', 
                padding: '0 10px',
                height: '26px', // Tinggi tetap agar presisi
                fontSize: '9px', 
                fontWeight: 'bold',
                letterSpacing: '0.5px'
              }}
            >
              F-BRIN-02-02
            </div>
          </div>

          {/* JUDUL FORM */}
          <div style={{ textAlign: 'center', marginBottom: '15px' }}>
            <h1 style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', margin: 0 }}>
              Formulir Permohonan Izin Menggunakan Lab/Proses/Preparasi/Workshop dan Fasilitas Lain Di Luar Jam Kerja
            </h1>
            {/* OPSI LAIN: MENAMPILKAN NOMOR SURAT DI BAWAH JUDUL */}
            <p style={{ margin: '3px 0 0 0', fontSize: '10px', fontWeight: 'bold' }}>
              Nomor: {nomorSuratFinal}
            </p>
          </div>

          {/* TABEL PROFIL PEMOHON */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }} border={1} cellPadding={4}>
            <tbody>
              <tr>
                <td style={{ width: '30%', fontWeight: 'bold' }}>Nama Sivitas/Pembimbing BRIN <br /><span style={{ fontSize: '8px', fontWeight: 'normal', fontStyle: 'italic' }}>*wajib mendampingi selama kegiatan</span></td>
                <td style={{ width: '2%' }}>:</td>
                <td>{data.nama_pemohon}</td>
              </tr>
              <tr>
                {/* 👈 LABEL DINAMIS: NIM / NIK ATAU NIP */}
                <td style={{ fontWeight: 'bold' }}>{labelIdentitas}</td>
                <td>:</td>
                <td>{data.nip_pemohon || '-'}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold' }}>No Kontak (WA)</td>
                <td>:</td>
                <td>{data.no_hp_pemohon || '-'}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold' }}>Satuan Kerja / Pusat Riset</td>
                <td>:</td>
                <td>{data.satuan_kerja || 'PRTPP BRIN'}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold' }}>Judul Penelitian</td>
                <td>:</td>
                <td>{data.judul_penelitian || '-'}</td>
              </tr>
            </tbody>
          </table>

          {/* TABEL MAHASISWA */}
          <p style={{ fontWeight: 'bold', margin: '6px 0 4px 0' }}>Mahasiswa yang Mengikuti:</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }} border={1} cellPadding={4}>
            <thead>
              <tr style={{ backgroundColor: '#F1F5F9', textAlign: 'left' }}>
                <th style={{ width: '8%' }}>No</th>
                <th style={{ width: '42%' }}>Nama</th>
                <th style={{ width: '25%' }}>NIM</th>
                <th style={{ width: '25%' }}>No Kontak</th>
              </tr>
            </thead>
            <tbody>
              {data.daftar_mahasiswa && data.daftar_mahasiswa.length > 0 ? (
                data.daftar_mahasiswa.map((m, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{m.nama}</td>
                    <td>{m.nim}</td>
                    <td>{m.no_hp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', fontStyle: 'italic', color: '#64748B' }}>Tidak ada mahasiswa pendamping</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* JADWAL & PENDAMPING */}
          <p style={{ margin: '6px 0 4px 0' }}>Untuk melakukan penelitian di luar jam kerja pada jadwal sebagai berikut:</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }} border={1} cellPadding={4}>
            <tbody>
              <tr>
                <td style={{ width: '30%', fontWeight: 'bold' }}>Hari / Tanggal</td>
                <td style={{ width: '2%' }}>:</td>
                <td>{new Date(data.tanggal_lembur).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold' }}>Pukul</td>
                <td>:</td>
                <td>{data.waktu_mulai} - {data.waktu_selesai} WIB</td>
              </tr>
            </tbody>
          </table>

          {/* TABEL PERISET PENDAMPING/PENGELOLA LAB */}
          <p style={{ fontWeight: 'bold', margin: '6px 0 4px 0' }}>Periset Pendamping <span style={{ fontSize: '8px', fontWeight: 'normal', fontStyle: 'italic' }}>*dari pengelola laboratorium jika diperlukan</span>:</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }} border={1} cellPadding={4}>
            <thead>
              <tr style={{ backgroundColor: '#F1F5F9', textAlign: 'left' }}>
                <th style={{ width: '8%' }}>No</th>
                <th style={{ width: '42%' }}>Nama</th>
                <th style={{ width: '25%' }}>NIP</th>
                <th style={{ width: '25%' }}>No Kontak</th>
              </tr>
            </thead>
            <tbody>
              {data.daftar_pendamping && data.daftar_pendamping.length > 0 ? (
                data.daftar_pendamping.map((p, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{p.nama}</td>
                    <td>{p.nip}</td>
                    <td>{p.no_hp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', fontStyle: 'italic', color: '#64748B' }}>Sivitas BRIN mendampingi secara mandiri</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* ALASAN & FASILITAS */}
          <p style={{ margin: '6px 0 4px 0' }}>Adapun alasan dan fasilitas lembur yang dipergunakan:</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }} border={1} cellPadding={4}>
            <tbody>
              <tr>
                <td style={{ width: '30%', fontWeight: 'bold' }}>Alasan Lembur</td>
                <td style={{ width: '2%' }}>:</td>
                <td>{data.tujuan_lembur}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold' }}>Laboratorium Yang Dipakai</td>
                <td>:</td>
                <td>
                  <ol style={{ margin: 0, paddingLeft: '16px' }}>
                    {data.daftar_lab && data.daftar_lab.map((lab, i) => (
                      <li key={i}>{lab}</li>
                    ))}
                  </ol>
                </td>
              </tr>
            </tbody>
          </table>

          {/* CATATAN KETENTUAN */}
          <div style={{ border: '1px solid #000', padding: '6px 10px', fontSize: '9px', marginBottom: '15px', backgroundColor: '#F8FAFC' }}>
            <strong>Catatan:</strong>
            <ol style={{ margin: '2px 0 0 0', paddingLeft: '14px' }}>
              <li>Formulir ditunjukkan kepada petugas saat memasuki laboratorium.</li>
              <li>Pembimbing BRIN wajib mendampingi secara offline selama pelaksanaan kegiatan.</li>
              <li>Ketua Kelompok Riset terkait wajib menyetujui atau diberitahukan tentang pengajuan lembur.</li>
              <li>Tembusan ke Ketua Tim Layanan Operasional Kawasan dan bagian keamanan.</li>
              <li>Diajukan maksimal 1 hari sebelum kegiatan.</li>
            </ol>
          </div>

          {/* BLOK TANDA TANGAN 3 KOLOM */}
          <div style={{ display: 'flex', justifyBetween: 'space-between', textAlign: 'center', marginTop: '10px' }}>
            
            {/* TTE KETUA TIM / MANAJER LAB */}
            <div style={{ width: '32%' }}>
              <p style={{ margin: 0 }}>Menyetujui,</p>
              <p style={{ margin: '0 0 4px 0', fontWeight: 'bold' }}>Manajer Laboratorium</p>
              <img src="https://i.ibb.co.com/DD6yy5zk/tte-BRIN.png" alt="TTE" crossOrigin="anonymous" style={{ width: '100px', height: 'auto', margin: '2px auto' }} />
              <p style={{ margin: 0, fontWeight: 'bold' }}>{data.nama_manajer_lab || "Khoirun Nisa’, S.Si., M.Sc., Ph.D"}</p>
              <p style={{ margin: 0 }}>NIP. {data.nip_manajer_lab || "197907142002122002"}</p>
            </div>

            {/* QR CODE & KEAMANAN */}
            <div style={{ width: '32%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <p style={{ margin: '0 0 4px 0' }}>Mengetahui,</p>
              <p style={{ margin: '0 0 4px 0', fontWeight: 'bold' }}>Petugas Keamanan</p>
              {qrImageUrl && <img src={qrImageUrl} alt="QR" style={{ width: '65px', height: '65px', margin: '2px 0' }} />}
              <p style={{ margin: 0, fontSize: '9px', fontStyle: 'italic' }}>Verifikasi Sistem Operasional</p>
            </div>

            {/* PEMOHON (SIVITAS/PEMBIMBING) */}
            <div style={{ width: '32%' }}>
              <p style={{ margin: 0 }}>Pemohon,</p>
              <p style={{ margin: '0 0 4px 0', fontWeight: 'bold' }}>Sivitas / Pembimbing BRIN</p>
              <img src="https://i.ibb.co.com/DD6yy5zk/tte-BRIN.png" alt="TTE" crossOrigin="anonymous" style={{ width: '100px', height: 'auto', margin: '2px auto' }} />
              <p style={{ margin: 0, fontWeight: 'bold' }}>{data.nama_pemohon}</p>
              <p style={{ margin: 0 }}>{labelIdentitas}. {data.nip_pemohon || '-'}</p>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}