// src/app/(protected)/dashboard/page.tsx
import { createClient } from '../../../lib/supabase/server';
import { redirect } from 'next/navigation';
import CancelButton from './CancelButton';
import Link from 'next/link';
import LiveButtons from './LiveButtons';
import HostActionButtons from './HostActionButtons';
import InventoryActionButtons from './InventoryActionButtons';
import LemburActionButtons from './LemburActionButtons';
import PerpanjanganActionButtons from './PerpanjanganActionButtons';
import BebasLabActionButtons from './BebasLabActionButtons';
import VerifikasiAkunButtons from './VerifikasiAkunButtons';
import StokProyekList from './StokProyekList';
import PanelPermintaanDanArsip from './PanelPermintaanDanArsip';
import EditProfileModal from './EditProfileModal';
import TambahStokProyekMenu from './TambahStokProyekMenu';
import PushNotificationToggle from './PushNotificationToggle';
import PushNotificationModal from './PushNotificationModal';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Dasbor Periset - ORPPLabGK' };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // 1. DATA PROFIL & PERAN
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return <div>Gagal memuat profil.</div>;
  
  const isInternal = profile.tipe_user?.toLowerCase().includes('internal');
  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');

  const isAksesTerkunci = isEksternal && (profile?.status_akun !== 'Aktif' || !profile?.lulus_k3);

  let namaHost = '-';
  if (!isInternal && profile.host_id) {
    const { data: hostData } = await supabase.from('profiles').select('nama_lengkap').eq('id', profile.host_id).single();
    if (hostData) namaHost = hostData.nama_lengkap;
  }

  if (isEksternal && profile?.status_akun === 'Aktif' && !profile?.lulus_k3) {
    redirect('/layanan/induksi'); 
  }

  // ================= DATA KHUSUS HOST / OWNER (HANYA INTERNAL) =================
  const { data: ajuanAkunBimbingan } = await supabase.from('profiles').select('id, nama_lengkap, instansi, jenjang_eksternal, program_studi, nim_nik').eq('host_id', user.id).eq('status_akun', 'Menunggu Verifikasi Host').order('nama_lengkap', { ascending: true });
  const { data: ajuanBimbinganAlat } = await supabase.from('jadwal_reservasi').select('*, profiles!user_id(nama_lengkap, instansi), katalog_alat(nama_alat)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('waktu_mulai_rencana', { ascending: true });
  const { data: ajuanInventarisHost } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      host:host_id(nama_lengkap),
      katalog_inventaris(
        nama_barang,
        satuan,
        kategori,
        lokasi_simpan,
        kategori_kepemilikan,
        pemilik_id,
        profiles:pemilik_id(nama_lengkap)
      )
    `)
    .eq('host_id', user.id)
    .eq('persetujuan_host', 'Menunggu');

  const { data: ajuanInventarisOwnerRaw } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *,
      profiles:pemohon_id(nama_lengkap, instansi),
      host:host_id(nama_lengkap),
      katalog_inventaris!inner(
        nama_barang,
        satuan,
        kategori,
        lokasi_simpan,
        kategori_kepemilikan,
        pemilik_id,
        profiles:pemilik_id(nama_lengkap)
      )
    `)
    .eq('katalog_inventaris.pemilik_id', user.id)
    .eq('persetujuan_pemilik', 'Menunggu');

  const hostReqIds = ajuanInventarisHost?.map(req => req.id) || [];
  const ajuanInventarisOwner = ajuanInventarisOwnerRaw?.filter(req => !hostReqIds.includes(req.id));

  const { data: ajuanLemburHost } = await supabase.from('pengajuan_lembur').select('*, profiles!user_id(nama_lengkap, instansi)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('tanggal_lembur', { ascending: true });
  const { data: ajuanPerpanjanganHost } = await supabase.from('pengajuan_perpanjangan').select('*, profiles!user_id(nama_lengkap, instansi)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('tanggal_berakhir_lama', { ascending: true });
  const { data: ajuanBebasLabHost } = await supabase.from('pengajuan_bebas_lab').select('*, profiles!user_id(nama_lengkap, instansi)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('created_at', { ascending: true });

  const totalTugas = (ajuanAkunBimbingan?.length || 0) + (ajuanBimbinganAlat?.length || 0) + (ajuanInventarisHost?.length || 0) + (ajuanInventarisOwner?.length || 0) + (ajuanLemburHost?.length || 0) + (ajuanPerpanjanganHost?.length || 0) + (ajuanBebasLabHost?.length || 0);

  // ================= DATA UMUM & ARSIP (SEMUA USER) =================
  const { data: allReservasi } = await supabase
  .from('jadwal_reservasi')
  .select(`
    *,
    katalog_alat ( nama_alat, lokasi, parameter_logbook ),
    host:profiles!host_id ( nama_lengkap, no_hp )
  `)
  .eq('user_id', user.id);
  
  const { data: myRequests } = await supabase
    .from('pengajuan_inventaris')
    .select(`*, katalog_inventaris!inner (nama_barang, satuan, pemilik_id, profiles (nama_lengkap, no_hp))`)
    .eq('pemohon_id', user.id)
    .order('created_at', { ascending: false });

  const { data: myStock } = await supabase
  .from('katalog_inventaris')
  .select(`
    *,
    profiles (
      nama_lengkap
    )
  `)
  .eq('pemilik_id', user.id)
  .order('nama_barang', { ascending: true });

  // === DATA LAYANAN ADMINISTRASI PRIBADI ===
  const { data: myLembur } = await supabase
  .from('pengajuan_lembur')
  .select(`
    *,
    profiles:user_id (
      id,
      nama_lengkap,
      nip,
      nim_nik,
      no_hp,
      instansi,
      asal_kelris,
      tipe_user
    )
  `)
  .eq('user_id', user.id)
  .order('created_at', { ascending: false });
  let myPerpanjangan: any[] | null = [];
  let myBebasLab: any[] | null = [];

  if (isEksternal) {
    const [resPerp, resBebas] = await Promise.all([
      supabase.from('pengajuan_perpanjangan').select('id, created_at, status_pengajuan, tanggal_berakhir_lama, tanggal_berakhir_baru, alasan_perpanjangan').eq('user_id', user.id),
      supabase.from('pengajuan_bebas_lab').select('id, created_at, status_pengajuan, catatan_admin').eq('user_id', user.id)
    ]);
    myPerpanjangan = resPerp.data;
    myBebasLab = resBebas.data;
  }

  const now = new Date();
  const jadwalAktif = (allReservasi ?? []).filter(item => !['Selesai', 'Batal', 'Ditolak'].includes(item.status_reservasi) && new Date(item.waktu_selesai_rencana) >= now).sort((a, b) => new Date(a.waktu_mulai_rencana).getTime() - new Date(b.waktu_mulai_rencana).getTime());
  const riwayatAlat = (allReservasi ?? []).filter(item => ['Selesai', 'Batal', 'Ditolak'].includes(item.status_reservasi) || new Date(item.waktu_selesai_rencana) < now).sort((a, b) => new Date(b.waktu_mulai_rencana).getTime() - new Date(a.waktu_mulai_rencana).getTime());

  const formatTgl = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // =========================================================================
  // LOGIKA POIN KEDISIPLINAN
  // =========================================================================
  const poin = profile.poin_disiplin ?? 100;
  const colorPoin = poin >= 80 ? 'text-emerald-500' : poin >= 60 ? 'text-amber-500' : 'text-rose-500';
  const statusPoin = poin >= 80 ? 'Sangat Baik' : poin >= 60 ? 'Hati-hati' : 'Buruk';

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-20 transition-colors duration-300 overflow-x-hidden md:overflow-visible">
  
  {/* MODAL PENGINGAT NOTIFIKASI PWA (Client Component) */}
      <PushNotificationModal />
      
  {/* HEADER PROFIL */}
  <div className={`rounded-3xl p-6 sm:p-8 border shadow-sm mb-10 flex flex-col md:flex-row justify-between items-center gap-6 relative transition-colors duration-300 ${isInternal ? 'bg-emerald-900 dark:bg-emerald-950 border-emerald-800 dark:border-emerald-900' : 'bg-blue-900 dark:bg-blue-950 border-blue-800 dark:border-blue-900'}`}>
    
    {/* PANGGIL KOMPONEN EDIT PROFILE DI SINI (Di kanan atas card) */}
    <EditProfileModal profile={profile} />

    {/* Dekorasi Latar Belakang (z-0 agar di belakang) */}
    <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none z-0">
      <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/3"></div>
    </div>

    {/* ========================================================================= */}
    {/* KONTAINER KIRI (Avatar & Info) - UBAH MENJADI z-40 AGAR TOOLTIP DI ATAS TOMBOL */}
    {/* ========================================================================= */}
    <div className="flex items-center gap-5 sm:gap-6 z-40 w-full md:w-auto relative mt-2 md:mt-0">
      
      {/* AVATAR */}
      <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center text-2xl sm:text-3xl font-extrabold shadow-xl border-4 shrink-0 transition-colors ${isInternal ? 'bg-emerald-100 text-emerald-700 border-emerald-700 dark:border-emerald-800' : 'bg-blue-100 text-blue-700 border-blue-700 dark:border-blue-800'}`}>
        {profile.nama_lengkap?.charAt(0).toUpperCase()}
      </div>
      
      {/* INFORMASI TEKS */}
      <div className="text-white flex flex-col justify-center">
        
        {/* Baris 1: Nama & Label Internal/Eksternal */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1.5">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight leading-none">{profile.nama_lengkap}</h1>
          <span className={`text-[10px] font-black px-2.5 py-0.5 sm:py-1 rounded-lg uppercase tracking-widest transition-colors ${isInternal ? 'bg-emerald-500 text-emerald-950' : 'bg-blue-500 text-blue-950'}`}>
            {isInternal ? 'Internal BRIN' : 'Eksternal'}
          </span>
        </div>
        
        {/* Baris 2: NIP & Lencana Reputasi */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-1">
          {isInternal ? (
            <p className="text-emerald-100/80 font-medium text-xs sm:text-sm">NIP. {profile.nip || '-'} • {profile.asal_kelris}</p>
          ) : (
            <p className="text-blue-100/80 font-medium text-xs sm:text-sm">{profile.instansi} • {profile.jenjang_eksternal}</p>
          )}

          {/* LENCANA REPUTASI DENGAN EFEK HOVER & FOCUS TOOLTIP */}
          <div 
            className="relative group flex items-center" 
            tabIndex={0} 
            aria-haspopup="true"
          >
            <div className="flex items-center gap-1.5 bg-slate-900/40 hover:bg-slate-900/60 focus:bg-slate-900/60 px-3 py-1 rounded-lg border border-white/10 backdrop-blur-sm cursor-help transition-all duration-300 outline-none">
              <span className="text-sm">⭐</span>
              <span className={`text-xs font-extrabold ${colorPoin}`}>
                {poin} Poin <span className="hidden sm:inline">({statusPoin})</span>
              </span>
            </div>

            {/* ========================================================================= */}
            {/* Pop-up Tooltip Detail Penilaian (Diposisikan di atas semua elemen) */}
            {/* ========================================================================= */}
            <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[280px] sm:w-[330px] max-w-[85vw] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50 text-left pointer-events-auto origin-top-left sm:origin-top-right transform scale-95 group-hover:scale-100 group-focus-within:scale-100">
              
              {/* Header Tooltip */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5 mb-3 transition-colors">
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  Sistem Reputasi Disiplin
                </h4>
                <span className="text-[9px] sm:text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/50">
                  Akumulatif
                </span>
              </div>
              
              {/* Daftar Poin */}
              <div className="space-y-2 text-xs">
                <div className="flex gap-2 items-start">
                  <span className="font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded text-[10px] shrink-0">+2 Poin</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-tight text-[11px]">Selesai pakai alat & isi logbook tepat waktu.</p>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-1.5 py-0.5 rounded text-[10px] shrink-0">-2 Poin</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-tight text-[11px]">Terlewat mengisi logbook (&gt; 1 jam setelah sesi berakhir).</p>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-1.5 py-0.5 rounded text-[10px] shrink-0">-5 Poin</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-tight text-[11px]">Batal reservasi mendadak (&lt; 2 jam sebelum waktu mulai).</p>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="font-black text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 px-1.5 py-0.5 rounded text-[10px] shrink-0">-10 Poin</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-tight text-[11px]">Tidak hadir / No-show (&gt; 30 menit dari jadwal).</p>
                </div>
                <div className="flex gap-2 items-start">
                  <span className="font-black text-rose-600 dark:text-rose-500 bg-rose-50 dark:bg-rose-900/30 px-1.5 py-0.5 rounded text-[10px] shrink-0">-20 Poin</span>
                  <p className="text-slate-600 dark:text-slate-400 leading-tight text-[11px]">Meninggalkan alat dalam keadaan kotor atau rusak.</p>
                </div>
              </div>

              {/* Catatan Ambang Batas & Akumulasi */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 transition-colors">
                <p className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                  ⭐ <strong className="text-slate-700 dark:text-slate-300">Poin Bertambah:</strong> Akumulatif melampaui 100 sebagai rekam integritas.
                </p>
                <p className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                  ⚠️ <strong className="text-slate-700 dark:text-slate-300">Poin &lt; 60:</strong> Kehilangan hak Auto-ACC (wajib verifikasi Admin).
                </p>
                <p className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                  🚫 <strong className="text-slate-700 dark:text-slate-300">Poin &lt; 30:</strong> Akun ditangguhkan sementara.
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>

    {/* ========================================================================= */}
    {/* KONTAINER TOMBOL KANAN (Layer diatur ke z-10 agar berada di bawah tooltip) */}
    {/* ========================================================================= */}
    <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:items-center gap-2.5 z-10 w-full md:w-auto relative mt-4 md:mt-0">
      
      {/* 1. Toggle Notifikasi */}
      <div className="w-full sm:col-span-2 md:col-span-1 md:w-auto flex justify-center md:justify-start">
        <PushNotificationToggle />
      </div>

      {/* 2. Tombol Reservasi Alat */}
      {isAksesTerkunci ? (
        <button 
          disabled 
          className="w-full md:w-auto text-center bg-slate-200 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 px-5 py-3 rounded-2xl text-xs font-bold cursor-not-allowed border border-slate-200 dark:border-slate-800"
          title="Akun belum diverifikasi atau belum lulus induksi K3."
        >
          🔒 Reservasi Alat
        </button>
      ) : (
        <Link 
          href="/" 
          className="w-full md:w-auto text-center bg-slate-900/80 hover:bg-slate-900 text-white dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700 px-5 py-3 rounded-2xl text-xs font-bold transition-all shadow-md border border-white/10 flex items-center justify-center gap-1.5"
        >
          <span>+</span> Reservasi Alat
        </Link>
      )}

      {/* 3. Tombol Tambah Stok Bahan */}
      {isInternal && (
        <div className="w-full md:w-auto">
          <TambahStokProyekMenu />
        </div>
      )}
    </div>
  </div>
      

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* ================= KOLOM KIRI (TUGAS & JADWAL ALAT) ================= */}
        <div className="lg:col-span-7 flex flex-col gap-10">
          
          {isInternal && totalTugas > 0 && (
            <section className="bg-amber-50 dark:bg-amber-900/10 p-6 md:p-8 rounded-3xl border border-amber-200 dark:border-amber-900/50 shadow-sm relative overflow-hidden transition-colors duration-300">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500 dark:bg-amber-600"></div>
              <h2 className="text-xl font-extrabold text-amber-900 dark:text-amber-500 mb-6 flex items-center gap-3 transition-colors">
                <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span></span>
                Tugas Persetujuan ({totalTugas})
              </h2>
              <div className="space-y-4">
                {ajuanAkunBimbingan?.map((mhs: any) => (<div key={mhs.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-blue-600 dark:border-l-blue-500 transition-colors duration-300"><div className="flex justify-between items-start mb-3"><h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Aktivasi Mahasiswa</h3><span className="text-[9px] font-black bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded uppercase">Daftar</span></div><p className="text-sm font-bold text-slate-700 dark:text-slate-200 transition-colors">{mhs.nama_lengkap}</p><VerifikasiAkunButtons userId={mhs.id} /></div>))}
                {ajuanBimbinganAlat?.map((ajuan: any) => (<div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-indigo-500 transition-colors"><div className="flex justify-between items-start mb-3"><h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">{ajuan.katalog_alat?.nama_alat}</h3><span className="text-[9px] font-black bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 px-2 py-1 rounded uppercase">Alat</span></div><p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p><HostActionButtons reservasiId={ajuan.id} /></div>))}
                {/* Pengajuan yang Membutuhkan Persetujuan Pembimbing/Host */}
                {ajuanInventarisHost?.map((ajuan: any) => {
                  const namaPemohon = ajuan.profiles?.nama_lengkap || 'Mahasiswa/Periset';
                  const instansiPemohon = ajuan.profiles?.instansi || 'PRTPP BRIN';
                  const namaHost = ajuan.host?.nama_lengkap || 'Tidak Ada Pembimbing';

                  const isFasilitasLab =
                    ajuan.katalog_inventaris?.kategori_kepemilikan === 'Fasilitas Lab' ||
                    !ajuan.katalog_inventaris?.kategori_kepemilikan;

                  const namaPemilik = isFasilitasLab
                    ? 'Fasilitas Lab'
                    : ajuan.katalog_inventaris?.profiles?.nama_lengkap || 'Periset Lab';

                  return (
                    <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-emerald-500 transition-colors space-y-3">
                      
                      {/* HEADER: BARANG + JUMLAH DIMINTA */}
                      <div className="flex justify-between items-start gap-3">
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm transition-colors truncate" title={ajuan.katalog_inventaris?.nama_barang}>
                            Req: {ajuan.katalog_inventaris?.nama_barang}
                          </h3>
                          <span className="inline-block text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md uppercase tracking-wider mt-0.5">
                            {ajuan.katalog_inventaris?.kategori || 'Bahan Lab'}
                          </span>
                        </div>

                        {/* BADGE JUMLAH DIMINTA DI SEBELAH KANAN */}
                        <div className="text-right shrink-0 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 px-2.5 py-1 rounded-xl">
                          <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Jumlah</p>
                          <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                            {ajuan.jumlah_diminta} {ajuan.katalog_inventaris?.satuan || 'Pcs'}
                          </p>
                        </div>
                      </div>

                      {/* KOTAK INFO DUA KOLOM: PEMOHON & PEMILIK BAHAN */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                        {/* KOLOM KIRI: PEMOHON */}
                        <div>
                          <p className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider">Pemohon (Mahasiswa/Bimbingan)</p>
                          <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{namaPemohon}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{instansiPemohon}</p>
                        </div>

                        {/* KOLOM KANAN: PEMILIK BAHAN */}
                        <div className="sm:border-l sm:border-slate-200/60 dark:sm:border-slate-700/60 sm:pl-3">
                          <p className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider">Sumber / Pemilik Bahan</p>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold mt-0.5 ${
                            isFasilitasLab
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}>
                            {isFasilitasLab ? 'Fasilitas Lab' : 'Pribadi/Proyek'}
                          </span>
                          <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                            {namaPemilik}
                          </p>
                        </div>
                      </div>

                      {/* ACTION BUTTONS & MODAL */}
                      <InventoryActionButtons
                        id={ajuan.id}
                        peran="host"
                        detail={{
                          namaPemohon,
                          instansiPemohon,
                          namaHost,
                          namaBarang: ajuan.katalog_inventaris?.nama_barang || 'Bahan Lab',
                          jumlahDiminta: ajuan.jumlah_diminta || 0,
                          satuanBarang: ajuan.katalog_inventaris?.satuan || 'Pcs',
                          kategoriKepemilikan: ajuan.katalog_inventaris?.kategori_kepemilikan || 'Fasilitas Lab',
                          namaPemilik,
                          lokasiSimpan: ajuan.katalog_inventaris?.lokasi_simpan || 'Lab Utama',
                          catatanPemohon: ajuan.tujuan_penggunaan || '-'
                        }}
                      />
                    </div>
                  );
                })}

                {/* Pengajuan yang Membutuhkan Persetujuan Pemilik Bahan */}
                {ajuanInventarisOwner?.map((ajuan: any) => {
                  const namaPemohon = ajuan.profiles?.nama_lengkap || 'Mahasiswa/Periset';
                  const instansiPemohon = ajuan.profiles?.instansi || 'PRTPP BRIN';
                  const namaHost = ajuan.host?.nama_lengkap || 'Tidak Ada Pembimbing';

                  const isFasilitasLab =
                    ajuan.katalog_inventaris?.kategori_kepemilikan === 'Fasilitas Lab' ||
                    !ajuan.katalog_inventaris?.kategori_kepemilikan;

                  const namaPemilik = isFasilitasLab
                    ? 'Fasilitas Lab'
                    : ajuan.katalog_inventaris?.profiles?.nama_lengkap || 'Periset Lab';

                  return (
                    <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-purple-500 transition-colors space-y-3">
                      
                      {/* HEADER: BARANG + JUMLAH DIMINTA */}
                      <div className="flex justify-between items-start gap-3">
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm transition-colors truncate" title={ajuan.katalog_inventaris?.nama_barang}>
                            Req: {ajuan.katalog_inventaris?.nama_barang}
                          </h3>
                          <span className="inline-block text-[9px] font-black text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 rounded-md uppercase tracking-wider mt-0.5">
                            {ajuan.katalog_inventaris?.kategori || 'Bahan Lab'}
                          </span>
                        </div>

                        {/* BADGE JUMLAH DIMINTA DI SEBELAH KANAN */}
                        <div className="text-right shrink-0 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/50 px-2.5 py-1 rounded-xl">
                          <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Jumlah</p>
                          <p className="text-xs font-black text-purple-600 dark:text-purple-400">
                            {ajuan.jumlah_diminta} {ajuan.katalog_inventaris?.satuan || 'Pcs'}
                          </p>
                        </div>
                      </div>

                      {/* KOTAK INFO DUA KOLOM: PEMOHON & PEMILIK BAHAN */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                        {/* KOLOM KIRI: PEMOHON */}
                        <div>
                          <p className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider">Pemohon (Mahasiswa/Bimbingan)</p>
                          <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{namaPemohon}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{instansiPemohon}</p>
                        </div>

                        {/* KOLOM KANAN: PEMILIK BAHAN */}
                        <div className="sm:border-l sm:border-slate-200/60 dark:sm:border-slate-700/60 sm:pl-3">
                          <p className="text-[9px] font-extrabold uppercase text-slate-400 tracking-wider">Sumber / Pemilik Bahan</p>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold mt-0.5 ${
                            isFasilitasLab
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                          }`}>
                            {isFasilitasLab ? 'Fasilitas Lab' : 'Periset Lab'}
                          </span>
                          <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                            {namaPemilik}
                          </p>
                        </div>
                      </div>

                      {/* ACTION BUTTONS & MODAL */}
                      <InventoryActionButtons
                        id={ajuan.id}
                        peran="pemilik"
                        detail={{
                          namaPemohon,
                          instansiPemohon,
                          namaHost,
                          namaBarang: ajuan.katalog_inventaris?.nama_barang || 'Bahan Lab',
                          jumlahDiminta: ajuan.jumlah_diminta || 0,
                          satuanBarang: ajuan.katalog_inventaris?.satuan || 'Pcs',
                          kategoriKepemilikan: ajuan.katalog_inventaris?.kategori_kepemilikan || 'Periset Lab',
                          namaPemilik,
                          lokasiSimpan: ajuan.katalog_inventaris?.lokasi_simpan || 'Lab Utama',
                          catatanPemohon: ajuan.tujuan_penggunaan || ajuan.catatan || '-'
                        }}
                      />
                    </div>
                  );
                })}
                {ajuanLemburHost?.map((ajuan: any) => (<div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-amber-400 transition-colors"><div className="flex justify-between items-start mb-3"><h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Izin Lembur</h3><span className="text-[9px] font-black bg-amber-50 text-amber-600 px-2 py-1 rounded uppercase">Akses</span></div><p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p><LemburActionButtons id={ajuan.id} peran="host" /></div>))}
                {ajuanPerpanjanganHost?.map((ajuan: any) => (<div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-orange-500 transition-colors"><div className="flex justify-between items-start mb-3"><h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Perpanjangan</h3><span className="text-[9px] font-black bg-orange-50 text-orange-600 px-2 py-1 rounded uppercase">Waktu</span></div><p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p><PerpanjanganActionButtons id={ajuan.id} peran="host" /></div>))}
                {ajuanBebasLabHost?.map((ajuan: any) => (<div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-teal-500 transition-colors"><div className="flex justify-between items-start mb-3"><h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Bebas Lab</h3><span className="text-[9px] font-black bg-teal-50 text-teal-600 px-2 py-1 rounded uppercase">Final</span></div><p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p><BebasLabActionButtons id={ajuan.id} peran="host" /></div>))}
              </div>
            </section>
          )}

          {!isInternal && (
            <section className="bg-blue-50/50 dark:bg-blue-900/20 p-6 rounded-3xl border border-blue-100 dark:border-blue-900/50 shadow-sm flex items-start gap-4 transition-colors duration-300">
               <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center text-xl shadow-sm border border-blue-100 dark:border-slate-700 shrink-0 transition-colors">🤝</div>
               <div><h3 className="text-sm font-extrabold text-blue-900 dark:text-blue-400 uppercase tracking-wider mb-1 transition-colors">Informasi Bimbingan</h3><p className="text-sm text-slate-700 dark:text-slate-300 transition-colors">Host Anda saat ini adalah <strong className="text-blue-700 dark:text-blue-400">{namaHost}</strong>.</p></div>
            </section>
          )}

          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-3 transition-colors">
              <span className="w-2 h-7 bg-indigo-600 dark:bg-indigo-500 rounded-full"></span> Jadwal Instrumen Saya
            </h2>
            <div className="space-y-4">
              {jadwalAktif.length > 0 ? jadwalAktif.map((item) => (
                <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm transition-colors duration-300">
                  <div className="flex justify-between items-start mb-4"><h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg transition-colors">{item.katalog_alat?.nama_alat}</h3><CancelButton id={item.id} /></div>
                  <div className="flex flex-col md:flex-row gap-4 mb-5">
                    <div className="flex-1 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 transition-colors"><p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1">Mulai</p><p className="text-sm font-medium text-slate-700 dark:text-slate-300">{formatTgl(item.waktu_mulai_rencana)}</p></div>
                    <div className="flex-1 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 transition-colors"><p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1">Selesai</p><p className="text-sm font-medium text-slate-700 dark:text-slate-300">{formatTgl(item.waktu_selesai_rencana)}</p></div>
                  </div>
                  <LiveButtons 
                    id={item.id} 
                    status={item.status_reservasi} 
                    mulaiRencana={item.waktu_mulai_rencana} 
                    selesaiRencana={item.waktu_selesai_rencana} 
                    reservasiFull={item} 
                  />
                </div>
              )) : (
                <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-400 text-sm transition-colors">Tidak ada jadwal instrumen mendatang.</div>
              )}
            </div>
          </section>
        </div>

        {/* ================= KOLOM KANAN (STOK & PANEL TERPADU) ================= */}
        <div className="lg:col-span-5 flex flex-col gap-10">
          
          {isInternal && (
            <section>
              <div className="flex justify-between items-end mb-6">
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3 transition-colors">
                  <span className="w-2 h-7 bg-emerald-600 dark:bg-emerald-500 rounded-full"></span> Stok Bahan Proyek
                </h2>
              </div>
              {/* TAMBAHKAN PROPS namaUser (profile.nama_lengkap) */}
              <StokProyekList 
                myStock={myStock || []} 
                namaUser={profile?.nama_lengkap} 
              />
            </section>
          )}

          <PanelPermintaanDanArsip 
            myRequests={myRequests || []} 
            riwayatAlat={riwayatAlat || []} 
            lemburData={myLembur || []}
            perpanjanganData={myPerpanjangan || []}
            bebasLabData={myBebasLab || []}
            namaPemohon={profile?.nama_lengkap || 'Periset'} 
          />

        </div>
      </div>
    </div>
  );
}