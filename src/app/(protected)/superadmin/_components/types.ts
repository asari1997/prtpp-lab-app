export interface StatusAkunStat {
  name: string;
  value: number;
  color: string;
}

export interface RoleUserStat {
  role: string;
  jumlah: number;
}

export interface StatusAlatStat {
  name: string;
  value: number;
  color: string;
}

export interface JenjangStat {
  jenjang: string;
  jumlah: number;
}

export interface InstansiStat {
  instansi: string;
  jumlah: number;
}

export interface MonthlyTrendStat {
  bulan: string;
  total: number;
  selesai: number;
  aktif: number;   // Disetujui / Sedang Berjalan / Menunggu
  batal: number;   // Batal / Ditolak
}

export interface TopToolStat {
  nama: string;
  jumlah: number;
}