// src/types/database.types.ts

export type UserRole = 'user' | 'admin' | 'superadmin';
export type TipeUser = 'Internal' | 'Eksternal';
export type JenjangEksternal = 'Mahasiswa TA/PKL' | 'Mahasiswa S2' | 'Mahasiswa S3' | 'Postdoc' | 'Lainnya';
export type StatusAkun = 'Menunggu Verifikasi' | 'Aktif' | 'Nonaktif';
export type StatusApproval = 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Tidak Perlu';

export interface Profile {
  id: string; // Sesuai auth.users
  nip: string | null;
  nama_lengkap: string;
  no_hp: string | null;
  role: UserRole;
  instansi: string | null;
  tipe_user: TipeUser;
  jenjang_eksternal: JenjangEksternal | null;
  asal_kelris: string | null;
  host_id: string | null;
  status_akun: StatusAkun;
  created_at: string;
}

export interface KatalogAlat {
  id: string;
  nama_alat: string;
  lokasi: string;
  kategori: string | null;
  status_operasional: 'Tersedia' | 'Perbaikan' | 'Rusak';
  spesifikasi: Record<string, any>; // Mengakomodasi JSONB
  created_at: string;
}

export interface KatalogAlat {
  id: string;
  nama_alat: string;
  lokasi: string;
  kategori: string;
  status_operasional: 'Tersedia' | 'Perbaikan' | 'Rusak';
  spesifikasi: {
    desc: string;
    spekKunci: string;
    spekNilai: string;
    gambar: string;
  };
  created_at: string;
}

export interface KatalogInventaris {
  id: string;
  nama_barang: string;
  kategori: string; // 'Bahan Kimia', 'Alat Gelas', 'Micropipet', 'Lainnya'
  kategori_kepemilikan: string; // 'Fasilitas Lab' atau 'Pribadi/Proyek'
  pemilik_id?: string | null;
  stok: number;
  satuan: string;
  lokasi_simpan?: string;
  deskripsi?: string;
  gambar?: string;
  created_at?: string;
  profiles?: {
    nama_lengkap: string;
  } | null; // Untuk mengambil nama pemilik jika itu milik pribadi
}