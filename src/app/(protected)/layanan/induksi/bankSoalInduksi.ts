// src/app/(protected)/layanan/induksi/bankSoalInduksi.ts

export interface SoalInduksi {
  id: number;
  kategori: 'Pengenalan Lab' | 'Tata Tertib' | 'K3 & Tanggap Darurat';
  soal: string;
  gambar?: string; // Isi dengan path '/images/induksi/nama-file.png' atau URL gambar
  keteranganGambar?: string;
  opsi: string[];
  jawabanBenar: number; // Indeks 0 = A, 1 = B, 2 = C, 3 = D
}

export const BANK_SOAL_INDUKSI: SoalInduksi[] = [
  // =========================================================================
  // BAGIAN 1: PENGENALAN LABORATORIUM PANGAN GUNUNGKIDUL (SOAL 1 - 15)
  // =========================================================================
  {
    id: 1,
    kategori: 'Pengenalan Lab',
    soal: 'Di manakah lokasi resmi Laboratorium Pangan Gunungkidul (LPG) BRIN berada?',
    opsi: [
      'Jl. Kaliurang Km 14, Sleman, Yogyakarta',
      'Jl. Jogja-Wonosari Km 31,5, Desa Gading, Kec. Playen, Gunungkidul',
      'Jl. Babarsari No. 21, Depok, Sleman',
      'Kawasan Sains Teknologi Samaun Samadikun, Bandung'
    ],
    jawabanBenar: 1
  },
  {
    id: 2,
    kategori: 'Pengenalan Lab',
    soal: 'Berapa jumlah gedung laboratorium utama yang dimiliki oleh Laboratorium Pangan Gunungkidul (LPG)?',
    opsi: ['2 Gedung', '3 Gedung', '4 Gedung', '5 Gedung'],
    jawabanBenar: 2
  },
  {
    id: 3,
    kategori: 'Pengenalan Lab',
    soal: 'Perhatikan foto gedung laboratorium berwarna biru pada materi pengenalan lab. Gedung tersebut berfungsi sebagai:',
    gambar: '/images/induksi/gedung-biru.png',
    keteranganGambar: 'Gedung 1 dari 4 di KST Umar Anggara Jenie',
    opsi: [
      'Gedung Workshop',
      'Gedung Multi Proses Pangan',
      'Gedung Kerja Kolaboratif',
      'Gedung Laboratorium Terpadu'
    ],
    jawabanBenar: 2
  },
  {
    id: 4,
    kategori: 'Pengenalan Lab',
    soal: 'Laboratorium mana saja yang berlokasi di dalam Gedung Kerja Kolaboratif (Gedung Biru)?',
    opsi: [
      'Lab. Material Kemasan, Lab. Fisika Pangan, dan Lab. Kimia Pangan',
      'Lab. Biomolekular-Halal, Lab. Mikrobiologi Pangan, dan Lab. Mikologi Pangan',
      'Lab. Sensori, Lab. Pengembangan Produk, dan Proses Penepungan',
      'Workshop Mekanik dan Gudang Bahan Kimia'
    ],
    jawabanBenar: 1
  },
  {
    id: 5,
    kategori: 'Pengenalan Lab',
    soal: 'Gedung Laboratorium Terpadu di LPG ditandai dengan identitas warna bangunan:',
    gambar: '/images/induksi/gedung-kuning.png',
    opsi: ['Biru', 'Kuning', 'Orange', 'Hijau'],
    jawabanBenar: 1
  },
  {
    id: 6,
    kategori: 'Pengenalan Lab',
    soal: 'Fasilitas Line Proses Produksi Mie, Pengolahan Kakao/Kopi, dan Lab. Sensori berada di gedung:',
    gambar: '/images/induksi/gedung-orange.png',
    opsi: [
      'Gedung Laboratorium Terpadu',
      'Gedung Kerja Kolaboratif',
      'Gedung Multi Proses Pangan',
      'Gedung Workshop'
    ],
    jawabanBenar: 2
  },
  {
    id: 7,
    kategori: 'Pengenalan Lab',
    soal: 'Perhatikan gambar instrumen analitik di Gedung Kuning berikut ini (MA-3000). Alat ini digunakan untuk analisis:',
    gambar: '/images/induksi/alat-ma3000.png',
    keteranganGambar: 'Instrumen MA-3000 di Gedung Laboratorium Terpadu',
    opsi: [
      'Kadar merkuri (Mercury Analyzer)',
      'Struktur kristal (XRD)',
      'Tekstur dan viskositas (Rheometer)',
      'Kadar protein kasar (Kjeldahl)'
    ],
    jawabanBenar: 0
  },
  {
    id: 8,
    kategori: 'Pengenalan Lab',
    soal: 'Perhatikan gambar instrumen ekstraksi berikut yang ada di Gedung Kuning. Alat ini dikenal dengan nama:',
    gambar: '/images/induksi/alat-soxhlet.png',
    opsi: ['Spray Dryer', 'Soxhlet Extractor', 'Biofermentor', 'ELISA Reader'],
    jawabanBenar: 1
  },
  {
    id: 9,
    kategori: 'Pengenalan Lab',
    soal: 'Perhatikan gambar fasilitas pengujian pada Gedung Multi Proses Pangan berikut (bilik bernomor dengan pencahayaan warna berbeda). Fasilitas ini adalah:',
    gambar: '/images/induksi/lab-sensori.png',
    opsi: [
      'Ruang Steril Biosafety Cabinet',
      'Bilik Uji Organoleptik / Lab. Sensori',
      'Ruang Timbang Analitik',
      'Bilik Dekontaminasi Limbah B3'
    ],
    jawabanBenar: 1
  },
  {
    id: 10,
    kategori: 'Pengenalan Lab',
    soal: 'Instrumen berikut ini yang digunakan untuk analisis profil warna sampel pangan secara kuantitatif di Gedung Kuning adalah:',
    gambar: '/images/induksi/alat-chromameter.png',
    opsi: ['Chromameter', 'Rheometer', 'Histo Technician Analyzer', 'RT-PCR'],
    jawabanBenar: 0
  },
  {
    id: 11,
    kategori: 'Pengenalan Lab',
    soal: 'Tiga fungsi layanan utama yang disediakan oleh Laboratorium Pangan Gunungkidul (LPG) adalah:',
    opsi: [
      'Sertifikasi Halal, Produksi Massal, dan Ekspor Pangan',
      'Pengujian, Karakterisasi, dan Proses Pangan',
      'Kalibrasi Alat Kesehatan, Uji Klinis, dan Toksikologi',
      'Pelatihan UMKM, Inkubasi Bisnis, dan Pemasaran'
    ],
    jawabanBenar: 1
  },
  {
    id: 12,
    kategori: 'Pengenalan Lab',
    soal: 'Siapa sajakah kelompok pengguna yang dapat memanfaatkan fasilitas riset di LPG BRIN?',
    opsi: [
      'Hanya ASN Peneliti BRIN',
      'Sivitas BRIN, Visiting Researcher (VR), PostDoc, Mahasiswa RA, TA, dan Magang',
      'Hanya mahasiswa tingkat doktoral (S3)',
      'Masyarakat umum tanpa perlu pendampingan periset'
    ],
    jawabanBenar: 1
  },
  {
    id: 13,
    kategori: 'Pengenalan Lab',
    soal: 'Gedung ke-4 di Laboratorium Pangan Gunungkidul yang berwarna hijau berfungsi sebagai:',
    opsi: [
      'Gedung Workshop',
      'Gedung Administrasi Utama',
      'Gedung Laboratorium Mikrobiologi',
      'Gedung Penyimpanan Sampel Beku'
    ],
    jawabanBenar: 0
  },
  {
    id: 14,
    kategori: 'Pengenalan Lab',
    soal: 'Instrumen SEM, XRF, STA, dan Kjeldahl di LPG ditempatkan pada fasilitas:',
    opsi: [
      'Gedung Kerja Kolaboratif (Biru)',
      'Gedung Laboratorium Terpadu (Kuning)',
      'Gedung Multi Proses Pangan (Orange)',
      'Gedung Workshop (Hijau)'
    ],
    jawabanBenar: 1
  },
  {
    id: 15,
    kategori: 'Pengenalan Lab',
    soal: 'Platfrom resmi berbasis web yang digunakan untuk pengajuan layanan dan manajemen aktivitas laboratorium di LPG adalah:',
    opsi: [
      'elsa.brin.go.id saja',
      'Web Pengelola Lab LPG (prtpp-lab)',
      'Google Form manual tiap lantai',
      'Aplikasi Absensi Kepegawaian'
    ],
    jawabanBenar: 1
  },

  // =========================================================================
  // BAGIAN 2: TATA TERTIB LABORATORIUM BRIN (SOAL 16 - 30)
  // =========================================================================
  {
    id: 16,
    kategori: 'Tata Tertib',
    soal: 'Apa syarat wajib pertama sebelum seseorang diperbolehkan memasuki dan bekerja di dalam laboratorium BRIN?',
    opsi: [
      'Membawa alat gelas pribadi dari kampus',
      'Telah mengikuti briefing/pengarahan dan lulus safety induction dari Pengelola Lab',
      'Memiliki surat keterangan sehat dari puskesmas',
      'Sudah memiliki publikasi ilmiah internasional'
    ],
    jawabanBenar: 1
  },
  {
    id: 17,
    kategori: 'Tata Tertib',
    soal: 'Ketentuan pendampingan bagi siswa/mahasiswa yang menggunakan fasilitas riset atau peralatan laboratorium adalah:',
    opsi: [
      'Boleh mengoperasikan alat berat sendirian setelah membaca manual',
      'Periset pembimbing wajib mendampingi siswa/mahasiswa dalam penggunaan fasilitas/peralatan',
      'Cukup didampingi sesama rekan magang',
      'Pendampingan hanya diperlukan saat jam istirahat'
    ],
    jawabanBenar: 1
  },
  {
    id: 18,
    kategori: 'Tata Tertib',
    soal: 'Di manakah tas dan perlengkapan ATK pribadi harus disimpan saat pengguna berada di area laboratorium?',
    gambar: '/images/induksi/rambu-tas.png',
    keteranganGambar: 'Rambu larangan membawa tas ke dalam area lab',
    opsi: [
      'Di bawah meja preparasi agar mudah dijangkau',
      'Di atas rak bahan kimia yang kosong',
      'Di dalam loker yang telah disediakan di luar area kerja lab',
      'Di samping instrumen analitik'
    ],
    jawabanBenar: 2
  },
  {
    id: 19,
    kategori: 'Tata Tertib',
    soal: 'Identitas apa yang wajib selalu dikenakan oleh Sivitas BRIN, periset, mahasiswa, maupun tamu selama berada di laboratorium?',
    opsi: ['Pin keanggotaan kelris', 'Tanda pengenal (ID Card)', 'Kartu Tanda Penduduk (KTP)', 'Surat Tugas fisik di saku'],
    jawabanBenar: 1
  },
  {
    id: 20,
    kategori: 'Tata Tertib',
    soal: 'Terkait higiene dan larangan memasuki ruang laboratorium, manakah pernyataan yang BENAR sesuai Tata Tertib BRIN?',
    opsi: [
      'Diperbolehkan membawa anak kecil asalkan digendong',
      'Wanita berambut panjang tidak perlu mengikat rambut jika memakai jas lab',
      'Dilarang merokok, makan, minum, dan membawa anak kecil ke dalam laboratorium',
      'Makan dan minum diperbolehkan di meja komputer admin lab'
    ],
    jawabanBenar: 2
  },
  {
    id: 21,
    kategori: 'Tata Tertib',
    soal: 'Apa yang harus dipersiapkan pengguna pada tahap persiapan penelitian sebelum memulai eksperimen?',
    opsi: [
      'Log book penelitian, rencana kerja, bahan, serta identifikasi potensi bahaya & MSDS',
      'Hanya sampel penelitian tanpa perlu mencatat rencana kerja',
      'Surat bebas laboratorium',
      'Daftar inventaris seluruh gedung'
    ],
    jawabanBenar: 0
  },
  {
    id: 22,
    kategori: 'Tata Tertib',
    soal: 'Mengapa pengguna tidak disarankan bekerja sendirian di dalam laboratorium?',
    opsi: [
      'Agar pekerjaan cepat selesai',
      'Untuk mencegah risiko fatal jika terjadi kecelakaan/pingsan tanpa ada yang menolong',
      'Karena kunci pintu hanya bisa dibuka oleh dua orang',
      'Agar penggunaan listrik lebih hemat'
    ],
    jawabanBenar: 1
  },
  {
    id: 23,
    kategori: 'Tata Tertib',
    soal: 'Kode formulir resmi BRIN untuk pengajuan izin tertulis penggunaan laboratorium di luar hari/jam kerja (lembur) adalah:',
    opsi: ['F-BRIN-01-01', 'F-BRIN-02-02', 'F-BRIN-02-03', 'F-BRIN-04-01'],
    jawabanBenar: 1
  },
  {
    id: 24,
    kategori: 'Tata Tertib',
    soal: 'Apa kewajiban pengguna terhadap sampel dan bahan baku percobaan setelah selesai pengujian/analisis pada hari tersebut?',
    opsi: [
      'Meninggalkannya di meja kerja agar besok langsung dilanjutkan',
      'Dilarang menyimpan bahan baku/sampel di laboratorium setelah selesai pengujian tanpa prosedur penyimpanan berlabel',
      'Membuang semua sampel padat ke saluran wastafel',
      'Menyimpannya di dalam lemari asam dalam kondisi terbuka'
    ],
    jawabanBenar: 1
  },
  {
    id: 25,
    kategori: 'Tata Tertib',
    soal: 'Terkait kelistrikan saat penutupan kegiatan laboratorium, tindakan yang tepat adalah:',
    opsi: [
      'Mematikan seluruh panel MCB utama gedung',
      'Mencabut saklar listrik peralatan jika selesai digunakan, kecuali peralatan yang memang beroperasi 24 jam',
      'Membiarkan semua hotplate dan oven dalam mode standby',
      'Mencabut kabel kulkas penyimpanan reagen'
    ],
    jawabanBenar: 1
  },
  {
    id: 26,
    kategori: 'Tata Tertib',
    soal: 'Bolehkah pengguna memindahkan peralatan laboratorium antar-ruangan untuk mempermudah riset?',
    opsi: [
      'Boleh, asalkan dikembalikan sebelum jam 16.00 WIB',
      'Dilarang memindahkan alat tanpa seizin Pengelola Lab',
      'Boleh jika alat berukuran kecil',
      'Boleh atas persetujuan sesama mahasiswa'
    ],
    jawabanBenar: 1
  },
  {
    id: 27,
    kategori: 'Tata Tertib',
    soal: 'Apa kewenangan Pengelola Lab apabila menemukan pengguna yang melanggar tata tertib laboratorium?',
    opsi: [
      'Memberikan denda tunai di tempat',
      'Berhak menghentikan kegiatan pengguna di laboratorium secara langsung',
      'Menyita barang pribadi pengguna',
      'Menutup akses gedung untuk semua periset selama satu bulan'
    ],
    jawabanBenar: 1
  },
  {
    id: 28,
    kategori: 'Tata Tertib',
    soal: 'Setelah menyelesaikan seluruh rangkaian penelitian, PKL, magang, atau Tugas Akhir, pengguna wajib mengisi formulir:',
    opsi: [
      'Formulir Permohonan Lembur (F-BRIN-02-02)',
      'Formulir Bebas Laboratorium (F-BRIN-02-03) serta mengembalikan ID Card dan barang pinjaman',
      'Formulir Peminjaman Kendaraan Dinas',
      'Formulir Pengadaan Bahan Kimia'
    ],
    jawabanBenar: 1
  },
  {
    id: 29,
    kategori: 'Tata Tertib',
    soal: 'Urutan 5R (budaya kerja ringkas & bersih) yang diterapkan di kawasan laboratorium adalah:',
    gambar: '/images/induksi/poster-5r.png',
    keteranganGambar: 'Poster Kawasan 5R pada modul K3 Laboratorium',
    opsi: [
      'Rapi - Rajin - Ramah - Resik - Rawat',
      'Ringkas - Rapi - Resik - Rawat - Rajin',
      'Ringkas - Resik - Rapi - Rajin - Rawat',
      'Rencana - Rapi - Resik - Rawat - Rekam'
    ],
    jawabanBenar: 1
  },
  {
    id: 30,
    kategori: 'Tata Tertib',
    soal: 'Dalam prinsip 5R, tindakan "memilih dan memisahkan barang yang tidak perlu dari area meja kerja" termasuk dalam tahapan:',
    gambar: '/images/induksi/poster-5r.png',
    opsi: ['Ringkas', 'Rapi', 'Resik', 'Rawat'],
    jawabanBenar: 0
  },

  // =========================================================================
  // BAGIAN 3: K3, SIMBOL BAHAYA, APD & TANGGAP DARURAT (SOAL 31 - 50)
  // =========================================================================
  {
    id: 31,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Apa tiga tujuan pokok Keselamatan dan Kesehatan Kerja (K3) menurut UU No. 1 Tahun 1970?',
    opsi: [
      'Mempercepat publikasi, menghemat anggaran, dan mengurangi jam kerja',
      'Melindungi pekerja, menjamin keamanan alat/sumber produksi, dan meningkatkan efisiensi',
      'Menghindari audit eksternal, menekan biaya listrik, dan menambah kapasitas ruang',
      'Membatasi jumlah mahasiswa magang dan memperketat jam masuk'
    ],
    jawabanBenar: 1
  },
  {
    id: 32,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan foto kondisi meja laboratorium berikut ini. Mengapa kondisi tersebut diberi tanda silang merah (dilarang)?',
    gambar: '/images/induksi/meja-berantakan.png',
    keteranganGambar: 'Contoh kondisi meja kerja yang tidak memenuhi standar K3',
    opsi: [
      'Karena warna meja terlalu gelap',
      'Meja kerja penuh barang tak tertata, sarung tangan bekas tergeletak, dan botol kimia berisiko tumpah/kontaminasi',
      'Karena tidak ada komputer di atas meja',
      'Karena peralatan gelas terlalu sedikit'
    ],
    jawabanBenar: 1
  },
  {
    id: 33,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan gambar rambu wajib K3 berwarna biru berikut ini. Apa arti simbol tersebut?',
    gambar: '/images/induksi/rambu-goggles.png',
    keteranganGambar: 'Simbol rambu K3 lingkaran biru dengan ikon kacamata',
    opsi: [
      'Dilarang memakai kacamata minus',
      'Wajib menggunakan pelindung mata (Wear Goggles)',
      'Area khusus pemeriksaan mata',
      'Wajib melepas pelindung wajah'
    ],
    jawabanBenar: 1
  },
  {
    id: 34,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan gambar rambu larangan berwarna merah berikut ini. Apa maksud dari rambu tersebut di laboratorium?',
    gambar: '/images/induksi/rambu-no-sandals.png',
    keteranganGambar: 'Simbol lingkaran merah dicoret dengan gambar sandal',
    opsi: [
      'Wajib melepas alas kaki sebelum masuk ruangan',
      'Dilarang menggunakan sandal / alas kaki terbuka (No Open Footwear)',
      'Area khusus mencuci sepatu',
      'Hanya boleh memakai sepatu hak tinggi'
    ],
    jawabanBenar: 1
  },
  {
    id: 35,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan simbol bahaya kimia (GHS) berbentuk belah ketupat merah berikut (ikon api di atas garis). Simbol ini menunjukkan bahan bersifat:',
    gambar: '/images/induksi/ghs-flammable.png',
    keteranganGambar: 'Simbol GHS: Nyala api di atas garis horizontal',
    opsi: [
      'Mudah Teroksidasi (Oxidizing)',
      'Mudah Terbakar (Flammable)',
      'Mudah Meledak (Explosive)',
      'Gas di Bawah Tekanan'
    ],
    jawabanBenar: 1
  },
  {
    id: 36,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan perbedaan simbol GHS berikut (ikon nyala api di atas huruf O/lingkaran). Apa arti simbol bahaya kimia ini?',
    gambar: '/images/induksi/ghs-oxidizing.png',
    keteranganGambar: 'Simbol GHS: Nyala api di atas lingkaran',
    opsi: [
      'Mudah Terbakar (Flammable)',
      'Mudah Teroksidasi / Oksidator (Oxidizing)',
      'Korosif (Corrosive)',
      'Bahaya Kronis (Health Hazard)'
    ],
    jawabanBenar: 1
  },
  {
    id: 37,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan simbol GHS dengan gambar dua tabung reaksi meneteskan cairan ke permukaan logam dan tangan. Simbol ini berarti:',
    gambar: '/images/induksi/ghs-corrosive.png',
    keteranganGambar: 'Simbol GHS: Cairan menetes merusak logam dan kulit',
    opsi: [
      'Toksisitas Tingkat Rendah',
      'Korosif (Corrosive) — dapat merusak jaringan kulit dan logam',
      'Berbahaya Bagi Lingkungan',
      'Mudah Meledak'
    ],
    jawabanBenar: 1
  },
  {
    id: 38,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan simbol GHS bergambar siluet tubuh manusia dengan tanda bintang/ledakan di bagian dada. Simbol ini menunjukkan:',
    gambar: '/images/induksi/ghs-chronic.png',
    keteranganGambar: 'Simbol GHS: Siluet tubuh dengan kerusakan internal',
    opsi: [
      'Iritasi kulit ringan',
      'Bahaya Kronis / Kesehatan Serius (karsinogenik, mutagenik, toksik reproduksi/organ)',
      'Gas bertekanan tinggi',
      'Bahan mudah terbakar'
    ],
    jawabanBenar: 1
  },
  {
    id: 39,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan simbol GHS bergambar pohon kering dan ikan mati. Apa makna simbol tersebut pada kemasan bahan kimia?',
    gambar: '/images/induksi/ghs-environment.png',
    keteranganGambar: 'Simbol GHS: Pohon kering dan ikan mati',
    opsi: [
      'Bahan aman dibuang ke taman',
      'Berbahaya bagi lingkungan perairan dan ekosistem (Environmental Hazard)',
      'Bahan pupuk organik',
      'Bahan mudah meledak jika terkena air'
    ],
    jawabanBenar: 1
  },
  {
    id: 40,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan simbol GHS bergambar tabung silinder hitam. Simbol ini memperingatkan adanya bahaya:',
    gambar: '/images/induksi/ghs-gas.png',
    keteranganGambar: 'Simbol GHS: Silinder gas',
    opsi: [
      'Cairan mudah menguap',
      'Gas di bawah tekanan (dapat meledak jika dipanaskan)',
      'Bahan radioaktif',
      'Korosif terhadap kaca'
    ],
    jawabanBenar: 1
  },
  {
    id: 41,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan foto peralatan keselamatan berwarna kuning pada koridor LPG berikut (DURATAP). Alat ini berfungsi sebagai:',
    gambar: '/images/induksi/duratap-eyewash.png',
    keteranganGambar: 'Unit keselamatan berwarna kuning di area koridor lab',
    opsi: [
      'Air minum siap saji untuk periset',
      'Emergency Shower dan Eye Wash Station untuk pembilasan darurat paparan bahan kimia',
      'Alat pencuci peralatan gelas kotor',
      'Hydrant pemadam kebakaran gedung'
    ],
    jawabanBenar: 1
  },
  {
    id: 42,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Berdasarkan poster prosedur pemakaian Eye Wash, berapa lama mata yang terkena percikan bahan kimia harus dibilas sebelum mendapatkan pertolongan medis?',
    gambar: '/images/induksi/cara-pakai-eyewash.png',
    keteranganGambar: 'Prosedur 5 langkah penggunaan Eye Wash',
    opsi: [
      'Minimal 1 menit',
      'Minimal 5 menit',
      'Minimal 15 menit sambil membuka kelopak mata dengan ibu jari dan telunjuk',
      'Cukup 30 detik lalu dikompres es'
    ],
    jawabanBenar: 2
  },
  {
    id: 43,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Bagaimana langkah pertama dan kedua untuk mengaktifkan pancaran air pada unit Eye Wash sesuai panduan?',
    gambar: '/images/induksi/cara-pakai-eyewash.png',
    opsi: [
      'Putar keran bawah lalu tutup mata rapat-rapat',
      'Cabut penutup/pull strap ke atas, lalu tekan tuas/pedal PUSH untuk mengalirkan air',
      'Tarik tuas segitiga di atas kepala',
      'Tekan tombol alarm merah di dinding'
    ],
    jawabanBenar: 1
  },
  {
    id: 44,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan foto fasilitas tanggap darurat berwarna merah dengan palang dorong horizontal berikut. Fasilitas ini adalah:',
    gambar: '/images/induksi/pintu-darurat.png',
    keteranganGambar: 'Pintu merah dengan panic bar di area laboratorium',
    opsi: [
      'Pintu ruang penyimpanan bahan peledak',
      'Pintu Darurat (Emergency Exit) yang tidak boleh terhalang barang apa pun',
      'Pintu ruang dingin (Cold Storage)',
      'Pintu akses khusus Kepala Pusat Riset'
    ],
    jawabanBenar: 1
  },
  {
    id: 45,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Jenis APAR apa yang tersedia di koridor/ruang Laboratorium Pangan Gunungkidul sesuai materi K3?',
    gambar: '/images/induksi/apar-p3k.png',
    keteranganGambar: 'APAR dan Kotak P3K di dinding laboratorium',
    opsi: ['APAR Air (Water)', 'APAR CO2', 'APAR Busa (Foam) 50 Liter', 'APAR Halon'],
    jawabanBenar: 1
  },
  {
    id: 46,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Kebakaran Kelas C adalah kebakaran yang disebabkan oleh kegagalan fungsi peralatan listrik (arus pendek). Media APAR apa yang DILARANG keras digunakan pada kebakaran Kelas B maupun Kelas C/D?',
    opsi: ['APAR CO2', 'APAR Dry Chemical Powder', 'APAR berbahan baku AIR', 'APAR HCFC'],
    jawabanBenar: 2
  },
  {
    id: 47,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Apa kepanjangan dari metode PASS dalam prosedur penggunaan APAR yang benar?',
    gambar: '/images/induksi/apar-pass.png',
    keteranganGambar: 'Infografis cara menggunakan APAR (PASS)',
    opsi: [
      'Push - Aim - Stop - Sweep',
      'Pull (Tarik pin) - Aim (Arahkan nozzle ke pangkal api) - Squeeze (Tekan tuas) - Sweep (Sapu dari sisi ke sisi)',
      'Pull - Alert - Spray - Save',
      'Point - Activate - Squeeze - Stand'
    ],
    jawabanBenar: 1
  },
  {
    id: 48,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan ilustrasi penanganan luka bakar kimia pada kulit (How to Treat a Chemical Burn). Berapa lama kulit yang terkena bahan kimia harus dibilas dengan air dingin mengalir?',
    gambar: '/images/induksi/chemical-burn.png',
    keteranganGambar: '4 langkah penanganan luka bakar kimia',
    opsi: [
      '5 menit saja',
      'Minimal 20 menit setelah melepas pakaian/perhiasan yang terkontaminasi',
      'Tidak perlu dibilas, langsung diolesi salep berminyak',
      'Dibilas selama 2 menit lalu dibalut kasa ketat'
    ],
    jawabanBenar: 1
  },
  {
    id: 49,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Jika bahan kimia yang mengenai kulit berbentuk serbuk/padatan kering (dry chemical), apa tindakan awal sebelum membilasnya dengan air?',
    gambar: '/images/induksi/chemical-burn.png',
    opsi: [
      'Langsung menyiram dengan air panas',
      'Menyapu/membersihkan sisa serbuk kering tersebut secara aman terlebih dahulu',
      'Menggosoknya dengan alkohol 96%',
      'Menutupnya langsung dengan plester kedap udara'
    ],
    jawabanBenar: 1
  },
  {
    id: 50,
    kategori: 'K3 & Tanggap Darurat',
    soal: 'Perhatikan poster prosedur evakuasi saat gempa bumi. Urutan tindakan yang tepat saat gempa terjadi di dalam laboratorium adalah:',
    gambar: '/images/induksi/evakuasi-gempa.png',
    keteranganGambar: '4 langkah prosedur evakuasi saat gempa bumi',
    opsi: [
      'Berlari panik ke luar sambil membawa botol reagen',
      'Tetap tenang & lindungi kepala -> Jauhi jendela/lemari mudah jatuh -> Berlindung di bawah meja kokoh -> Menuju titik evakuasi terdekat saat guncangan mereda',
      'Berdiri di dekat jendela kaca untuk melihat situasi luar',
      'Menggunakan lift barang untuk turun ke lantai 1'
    ],
    jawabanBenar: 1
  }
];