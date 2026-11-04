export interface AlatUtilisasi {
  id: string;
  nama: string;
  totalJamAktif: number;
  sesi: number;
  kategori: string;
  lokasi: string;
  status: string;
  utilisasiRate: number;
}

export interface UserDisiplin {
  id: string;
  nama_lengkap: string;
  instansi: string;
  tipe_user: string;
  poin_disiplin: number;
}

export interface BurnRateItem {
  nama: string;
  totalDipakai: number;
  stokSisa: number;
  satuan: string;
  lajuHarian: number;
  estimasiHariHabis: number;
}

export interface ReservasiStatusStat {
  name: string;
  value: number;
  color: string;
}

export interface HeatmapDetailCell {
  hari: string;
  jamBlock: string;
  totalSesi: number;
}