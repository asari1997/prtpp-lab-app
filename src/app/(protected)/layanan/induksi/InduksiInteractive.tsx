// src/app/(protected)/layanan/induksi/InduksiInteractive.tsx
'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { saveHasilInduksi } from '../../../../lib/actions/layanan';
// Hapus import useRouter dari next/navigation

// Data Soal (10 Pertanyaan)
const KUIS_DATA = [
  { soal: "Syarat pakaian kerja yang memenuhi standar keselamatan di laboratorium PRTPP adalah:", opsi: ["Jas lab terbuka, celana pendek, sepatu tertutup", "Kaos lengan panjang, celana panjang, sandal jepit", "Jas lab dikancingkan penuh, celana panjang, dan sepatu tertutup", "Pakaian bebas asalkan memakai sarung tangan"], jawabanBenar: 2 },
  { soal: "Sebelum membuka pintu keluar laboratorium setelah mereaksikan sampel, tindakan yang tepat adalah:", opsi: ["Mencuci tangan yang masih memakai sarung tangan", "Melepas sarung tangan dan membuangnya ke tempat sampah domestik", "Melepas sarung tangan dan membuangnya ke limbah khusus, lalu membuka pintu", "Tetap memakai sarung tangan untuk melindungi tangan dari gagang pintu"], jawabanBenar: 2 },
  { soal: "Pembuatan larutan yang melibatkan pelarut organik mudah menguap wajib dilakukan di:", opsi: ["Meja kerja bagian tengah", "Dekat jendela terbuka", "Dalam Lemari Asam (Fume Hood)", "Ruang bebas debu (LAF)"], jawabanBenar: 2 },
  { soal: "Fungsi utama dari dokumen MSDS adalah:", opsi: ["Mengetahui harga spesifikasi teknis", "Mengetahui informasi bahaya, sifat fisik, dan prosedur pertolongan pertama", "Mencatat riwayat instrumen", "Syarat administrasi riset"], jawabanBenar: 1 },
  { soal: "Tindakan terhadap botol kaca berisi sampel di dalam kulkas lab tanpa label apa pun adalah:", opsi: ["Menyimpannya sampai ada yang mencari", "Membuka dan mencium aromanya", "Membuang/memusnahkannya karena tidak teridentifikasi dan berbahaya", "Memindahkannya ke meja preparasi"], jawabanBenar: 2 },
  { soal: "Cara pembuangan limbah sisa pelarut Etanol dan Aseton yang benar adalah:", opsi: ["Dibuang ke wastafel mengalir", "Dimasukkan ke jerigen limbah Asam", "Dibiarkan menguap di lemari asam", "Dimasukkan ke jerigen limbah Organik Non-Halogen"], jawabanBenar: 3 },
  { soal: "Jika mata rekan kerja terciprat bahan kimia reaktif, pertolongan pertama yang harus dilakukan adalah:", opsi: ["Mengusap dengan tisu", "Membawa ke RS tanpa dibilas", "Segera ke Eyewash Station dan bilas mata minimal 15 menit", "Meneteskan obat mata komersial"], jawabanBenar: 2 },
  { soal: "Anda menggunakan pemanas mantel pada suhu 200°C. Karena harus rapat 2 jam, yang harus dilakukan adalah:", opsi: ["Membiarkan alat tetap menyala", "Mematikan alat, karena dilarang meninggalkan instrumen pemanas tanpa pengawasan", "Menitipkan pengawasan pada mahasiswa lain", "Menurunkan suhu menjadi 50°C"], jawabanBenar: 1 },
  { soal: "Langkah AWAL YANG SALAH saat terjadi tumpahan Asam Sulfat pekat di meja kerja adalah:", opsi: ["Melaporkan ke Admin", "Langsung mengelap tumpahan dengan kain/tisu biasa", "Menggunakan Spill Kit penetral", "Mengamankan area sekitar"], jawabanBenar: 1 },
  { soal: "Di manakah Anda diperbolehkan memakan bekal siang atau menyimpan minuman pribadi?", opsi: ["Di meja komputer instrumen", "Di dalam chiller bahan kimia rak bawah", "Di meja preparasi yang bersih", "Di luar area lab atau ruang istirahat khusus"], jawabanBenar: 3 }
];

export default function InduksiInteractive({ riwayat }: { riwayat: any }) {
  const [step, setStep] = useState<'materi' | 'kuis' | 'hasil'>('materi');
  const [jawaban, setJawaban] = useState<Record<number, number>>({});
  const [skorAkhir, setSkorAkhir] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const handlePilihJawaban = (idxSoal: number, idxOpsi: number) => {
    setJawaban(prev => ({ ...prev, [idxSoal]: idxOpsi }));
  };

  const handleSelesai = async () => {
    if (Object.keys(jawaban).length < KUIS_DATA.length) {
      alert('Harap jawab semua pertanyaan terlebih dahulu!');
      return;
    }

    let benar = 0;
    KUIS_DATA.forEach((item, idx) => {
      if (jawaban[idx] === item.jawabanBenar) benar++;
    });

    const skor = (benar / KUIS_DATA.length) * 100;
    const isLulus = skor >= 80;

    setSkorAkhir(skor);
    setStep('hasil');

    startTransition(async () => {
      await saveHasilInduksi(skor, isLulus);
    });
  };

  return (
    <>
      <Link href="/layanan" className="text-sm font-bold text-blue-600 hover:underline mb-6 inline-block">
        &larr; Kembali ke Layanan
      </Link>

      {/* HEADER STATUS */}
      {riwayat && step === 'materi' && (
        <div className={`p-4 rounded-2xl mb-8 flex items-center justify-between border ${riwayat.status_lulus ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          <div>
            <h3 className={`font-bold ${riwayat.status_lulus ? 'text-emerald-800' : 'text-red-800'}`}>
              Status K3: {riwayat.status_lulus ? '✅ Lulus Tersertifikasi' : '❌ Belum Memenuhi Syarat'}
            </h3>
            <p className="text-xs mt-1 text-slate-600">Nilai tes terakhir: <strong>{riwayat.skor_tes}</strong> ({new Date(riwayat.waktu_tes).toLocaleDateString('id-ID')})</p>
          </div>
          {riwayat.status_lulus && (
            <span className="text-[10px] font-bold px-3 py-1 bg-white rounded-lg text-emerald-600 shadow-sm">Anda sudah dapat melakukan riset.</span>
          )}
        </div>
      )}

      {/* ----------------- MODE MATERI ----------------- */}
      {step === 'materi' && (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
          <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Modul Keselamatan Laboratorium</h1>
          <p className="text-slate-500 mb-8 pb-6 border-b border-slate-100">Pelajari tata tertib K3 berikut. Anda diwajibkan lulus tes evaluasi (minimal skor 80) sebelum memulai aktivitas riset.</p>

          <div className="space-y-8 text-sm text-slate-700 leading-relaxed">
            <section>
              <h2 className="text-lg font-bold text-blue-700 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs">1</span> Tata Tertib & Akses</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Akses laboratorium hanya pada jam 08.00 - 16.00 WIB kecuali memiliki Surat Lembur.</li>
                <li>Dilarang keras makan, minum, merokok, atau menyimpan bahan makanan di dalam area riset atau kulkas sampel.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-blue-700 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs">2</span> Alat Pelindung Diri (APD)</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Wajib: Jas lab dikancingkan penuh, celana panjang, dan sepatu tertutup.</li>
                <li>Lepaskan sarung tangan kotor sebelum menyentuh fasilitas umum (gagang pintu, komputer instrumen).</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-blue-700 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs">3</span> Penanganan Bahan & Limbah</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Semua preparasi bahan volatil (mudah menguap) wajib di dalam <strong>Lemari Asam (Fume Hood)</strong>.</li>
                <li>Semua wadah sampel wajib memiliki Label Identitas. Wadah tanpa label akan dimusnahkan admin.</li>
                <li>Buang limbah cair ke jerigen sesuai kategori (Organik, Asam, Basa). Dilarang membuang ke wastafel.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-blue-700 mb-3 flex items-center gap-2"><span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs">4</span> Tanggap Darurat</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Jika mata/kulit terkena bahan kimia korosif, segera bilas di <strong>Eyewash Station</strong> minimal 15 menit.</li>
                <li>Jangan tinggalkan instrumen pemanas menyala tanpa pengawasan tanpa izin spesifik.</li>
              </ul>
            </section>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 bg-blue-50/50 p-6 rounded-2xl flex flex-col items-center text-center">
            <h3 className="font-bold text-slate-800 mb-2">Sudah memahami materi di atas?</h3>
            <p className="text-xs text-slate-500 mb-6 max-w-md">Kuis terdiri dari 10 pilihan ganda. Nilai kelulusan minimum adalah 80. Jika gagal, Anda harus membaca ulang dan mengulang tes.</p>
            <button onClick={() => setStep('kuis')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3.5 rounded-xl transition shadow-md">
              Mulai Evaluasi K3
            </button>
          </div>
        </div>
      )}

      {/* ----------------- MODE KUIS ----------------- */}
      {step === 'kuis' && (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
            <h1 className="text-xl font-extrabold text-slate-800">Evaluasi Pemahaman K3</h1>
            <span className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-lg">
              {Object.keys(jawaban).length} / 10 Terjawab
            </span>
          </div>

          <div className="space-y-10">
            {KUIS_DATA.map((item, qIdx) => (
              <div key={qIdx} className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <p className="font-bold text-slate-800 mb-4"><span className="text-blue-600 mr-2">{qIdx + 1}.</span> {item.soal}</p>
                <div className="space-y-3">
                  {item.opsi.map((opsiText, oIdx) => (
                    <label key={oIdx} className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${jawaban[qIdx] === oIdx ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-400' : 'bg-white border-slate-200 hover:border-blue-300'}`}>
                      <input 
                        type="radio" 
                        name={`soal-${qIdx}`} 
                        checked={jawaban[qIdx] === oIdx}
                        onChange={() => handlePilihJawaban(qIdx, oIdx)}
                        className="mt-1 w-4 h-4 text-blue-600"
                      />
                      <span className="text-sm text-slate-700 leading-tight">{opsiText}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={handleSelesai}
            disabled={isPending}
            className="w-full mt-10 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl transition shadow-lg disabled:opacity-50"
          >
            {isPending ? 'Memproses Hasil...' : 'Selesai & Kirim Jawaban'}
          </button>
        </div>
      )}

      {/* ----------------- MODE HASIL ----------------- */}
      {step === 'hasil' && skorAkhir !== null && (
        <div className="bg-white rounded-3xl p-10 border border-slate-200 shadow-sm text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center text-4xl shadow-inner">
            {skorAkhir >= 80 ? (
              <div className="w-full h-full bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">🎉</div>
            ) : (
              <div className="w-full h-full bg-red-100 text-red-600 rounded-full flex items-center justify-center">⚠️</div>
            )}
          </div>
          
          <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Skor Anda: {skorAkhir}</h1>
          
          {skorAkhir >= 80 ? (
            <div className="max-w-md mx-auto">
              <p className="text-emerald-600 font-bold text-lg mb-2">Selamat! Anda Lulus K3.</p>
              <p className="text-slate-500 text-sm mb-8">Hasil ini telah dicatat dalam sistem administrasi PRTPP. Anda sekarang memiliki izin untuk mulai menggunakan fasilitas laboratorium sesuai prosedur.</p>
              
              {/* PERUBAHAN: Bypass cache menggunakan window.location.href */}
              <button 
                onClick={() => {
                  window.location.href = '/dashboard';
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3.5 rounded-xl transition shadow-md block w-full"
              >
                Buka Dasbor Utama
              </button>
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              <p className="text-red-600 font-bold text-lg mb-2">Anda Belum Memenuhi Syarat.</p>
              <p className="text-slate-500 text-sm mb-8">Nilai minimum kelulusan adalah 80. Keselamatan adalah prioritas utama kami. Silakan pelajari ulang materi dengan cermat dan ikuti remidi.</p>
              <button 
                onClick={() => { 
                  setStep('materi'); 
                  setJawaban({}); 
                  setSkorAkhir(null); 
                }} 
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-8 py-3.5 rounded-xl transition shadow-md block w-full"
              >
                Pelajari Ulang & Remidi
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}