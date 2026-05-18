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
import RiwayatAdministrasi from './RiwayatAdministrasi';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Dasbor Peneliti - PRTPP Lab' };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // 1. DATA PROFIL & PERAN
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return <div>Gagal memuat profil.</div>;
  
  const isInternal = profile.tipe_user?.toLowerCase().includes('internal');

  // Ambil nama Host jika user adalah Eksternal
  let namaHost = '-';
  if (!isInternal && profile.host_id) {
    const { data: hostData } = await supabase.from('profiles').select('nama_lengkap').eq('id', profile.host_id).single();
    if (hostData) namaHost = hostData.nama_lengkap;
  }

  // ==========================================
  // LOGIKA REDIRECT OTOMATIS INDUKSI K3
  // ==========================================
  const isEksternal = profile?.tipe_user?.toLowerCase().includes('eksternal') || profile?.tipe_user?.toLowerCase().includes('mahasiswa');
  
  if (isEksternal && profile?.status_akun === 'Aktif' && !profile?.lulus_k3) {
    redirect('/layanan/induksi'); 
  }

  // ================= DATA KHUSUS HOST / OWNER (HANYA INTERNAL) =================
  
  // A. Verifikasi Akun
  const { data: ajuanAkunBimbingan } = await supabase
    .from('profiles')
    .select('id, nama_lengkap, instansi, jenjang_eksternal, program_studi, nim_nik')
    .eq('host_id', user.id)
    .eq('status_akun', 'Menunggu Verifikasi Host')
    .order('nama_lengkap', { ascending: true });

  // B. Reservasi Alat
  const { data: ajuanBimbinganAlat } = await supabase
    .from('jadwal_reservasi')
    .select('*, profiles!user_id(nama_lengkap, instansi), katalog_alat(nama_alat)')
    .eq('host_id', user.id)
    .eq('persetujuan_host', 'Menunggu')
    .order('waktu_mulai_rencana', { ascending: true });

  // C. Inventaris (Bahan)
  const { data: ajuanInventarisHost } = await supabase
    .from('pengajuan_inventaris')
    .select('*, profiles:pemohon_id(nama_lengkap, instansi), katalog_inventaris(nama_barang, satuan, pemilik_id)')
    .eq('host_id', user.id)
    .eq('persetujuan_host', 'Menunggu');

  const { data: ajuanInventarisOwnerRaw } = await supabase
    .from('pengajuan_inventaris')
    .select('*, profiles:pemohon_id(nama_lengkap, instansi), katalog_inventaris!inner(nama_barang, satuan, pemilik_id)')
    .eq('katalog_inventaris.pemilik_id', user.id)
    .eq('persetujuan_pemilik', 'Menunggu');

  // HILANGKAN KARTU GANDA
  const hostReqIds = ajuanInventarisHost?.map(req => req.id) || [];
  const ajuanInventarisOwner = ajuanInventarisOwnerRaw?.filter(req => !hostReqIds.includes(req.id));

  // D. Lembur, Perpanjangan, Bebas Lab
  const { data: ajuanLemburHost } = await supabase.from('pengajuan_lembur').select('*, profiles!user_id(nama_lengkap, instansi)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('tanggal_lembur', { ascending: true });
  const { data: ajuanPerpanjanganHost } = await supabase.from('pengajuan_perpanjangan').select('*, profiles!user_id(nama_lengkap, instansi)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('tanggal_berakhir_lama', { ascending: true });
  const { data: ajuanBebasLabHost } = await supabase.from('pengajuan_bebas_lab').select('*, profiles!user_id(nama_lengkap, instansi)').eq('host_id', user.id).eq('persetujuan_host', 'Menunggu').order('created_at', { ascending: true });

  const totalTugas = (ajuanAkunBimbingan?.length || 0) + (ajuanBimbinganAlat?.length || 0) + (ajuanInventarisHost?.length || 0) + (ajuanInventarisOwner?.length || 0) + (ajuanLemburHost?.length || 0) + (ajuanPerpanjanganHost?.length || 0) + (ajuanBebasLabHost?.length || 0);

  // ================= DATA UMUM (SEMUA USER) =================
  const { data: allReservasi } = await supabase.from('jadwal_reservasi').select('*, katalog_alat(nama_alat, parameter_logbook)').eq('user_id', user.id);

  // =========================================================================
  // PERBAIKAN: Mengosongkan filter .neq pemilik_id agar nilai NULL (Milik Lab) lolos query
  // =========================================================================
  const { data: myRequests, error: myRequestsError } = await supabase
    .from('pengajuan_inventaris')
    .select(`
      *, 
      katalog_inventaris!inner (
        nama_barang, 
        satuan,
        pemilik_id,
        profiles (nama_lengkap, no_hp)
      )
    `)
    .eq('pemohon_id', user.id)
    .order('created_at', { ascending: false });

  if (myRequestsError) {
    console.error("🚨 ERROR QUERY INVENTARIS SAYA:", myRequestsError.message);
  }
  // =========================================================================

  const { data: myStock } = await supabase.from('katalog_inventaris').select('*').eq('pemilik_id', user.id).order('nama_barang', { ascending: true });

  const now = new Date();
  const jadwalAktif = (allReservasi ?? []).filter(item => !['Selesai', 'Batal', 'Ditolak'].includes(item.status_reservasi) && new Date(item.waktu_selesai_rencana) >= now).sort((a, b) => new Date(a.waktu_mulai_rencana).getTime() - new Date(b.waktu_mulai_rencana).getTime());
  const riwayatAlat = (allReservasi ?? []).filter(item => ['Selesai', 'Batal', 'Ditolak'].includes(item.status_reservasi) || new Date(item.waktu_selesai_rencana) < now).sort((a, b) => new Date(b.waktu_mulai_rencana).getTime() - new Date(a.waktu_mulai_rencana).getTime());

  const formatTgl = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 pb-20 transition-colors duration-300">
      
      {/* HEADER PROFIL TERKATEGORISASI */}
      <div className={`rounded-3xl p-8 border shadow-sm mb-10 flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden transition-colors duration-300 ${isInternal ? 'bg-emerald-900 dark:bg-emerald-950 border-emerald-800 dark:border-emerald-900' : 'bg-blue-900 dark:bg-blue-950 border-blue-800 dark:border-blue-900'}`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/3"></div>
        
        <div className="flex items-center gap-6 z-10 w-full md:w-auto">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-extrabold shadow-xl border-4 transition-colors ${isInternal ? 'bg-emerald-100 text-emerald-700 border-emerald-700 dark:border-emerald-800' : 'bg-blue-100 text-blue-700 border-blue-700 dark:border-blue-800'}`}>
            {profile.nama_lengkap?.charAt(0).toUpperCase()}
          </div>
          <div className="text-white">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">{profile.nama_lengkap}</h1>
              <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest transition-colors ${isInternal ? 'bg-emerald-500 text-emerald-950' : 'bg-blue-500 text-blue-950'}`}>
                {isInternal ? 'Internal BRIN' : 'Eksternal'}
              </span>
            </div>
            {isInternal ? (
              <p className="text-emerald-100/80 font-medium text-sm">NIP. {profile.nip || '-'} • {profile.asal_kelris}</p>
            ) : (
              <p className="text-blue-100/80 font-medium text-sm">{profile.instansi} • {profile.jenjang_eksternal}</p>
            )}
          </div>
        </div>

        <div className="flex gap-3 z-10 w-full md:w-auto">
          <Link href="/" className="flex-1 md:flex-none text-center bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-6 py-3 rounded-xl text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-lg">+ Reservasi Alat</Link>
          {isInternal && <Link href="/dashboard/inventaris/tambah" className="flex-1 md:flex-none text-center bg-emerald-500 dark:bg-emerald-600 text-emerald-950 dark:text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-emerald-400 dark:hover:bg-emerald-500 transition-colors shadow-lg">+ Stok Bahan</Link>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* ================= KOLOM KIRI (TUGAS & JADWAL) ================= */}
        <div className="lg:col-span-7 flex flex-col gap-10">
          
          {/* TUGAS VALIDASI HOST */}
          {isInternal && totalTugas > 0 && (
            <section className="bg-amber-50 dark:bg-amber-900/10 p-6 md:p-8 rounded-3xl border border-amber-200 dark:border-amber-900/50 shadow-sm relative overflow-hidden transition-colors duration-300">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500 dark:bg-amber-600"></div>
              <h2 className="text-xl font-extrabold text-amber-900 dark:text-amber-500 mb-6 flex items-center gap-3 transition-colors">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                </span>
                Tugas Persetujuan ({totalTugas})
              </h2>
              
              <div className="space-y-4">
                {/* 1. Verifikasi Akun */}
                {ajuanAkunBimbingan?.map((mhs: any) => (
                  <div key={mhs.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-blue-600 dark:border-l-blue-500 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Aktivasi Mahasiswa Bimbingan</h3>
                      <span className="text-[9px] font-black bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2 py-1 rounded uppercase transition-colors">Pendaftaran</span>
                    </div>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 transition-colors">{mhs.nama_lengkap}</p>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 space-y-0.5 transition-colors">
                      <p>{mhs.instansi} • {mhs.program_studi}</p>
                      <p>{mhs.jenjang_eksternal} (NIM/NIK: {mhs.nim_nik})</p>
                    </div>
                    <VerifikasiAkunButtons userId={mhs.id} />
                  </div>
                ))}

                {/* 2. Validasi Alat */}
                {ajuanBimbinganAlat?.map((ajuan: any) => (
                  <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-indigo-500 dark:border-l-indigo-400 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">{ajuan.katalog_alat?.nama_alat}</h3>
                      <span className="text-[9px] font-black bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-1 rounded uppercase tracking-wider transition-colors">Instrumen</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p>
                    <HostActionButtons reservasiId={ajuan.id} />
                  </div>
                ))}

                {/* 3. Validasi Bahan (Host) */}
                {ajuanInventarisHost?.map((ajuan: any) => (
                  <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-emerald-500 dark:border-l-emerald-400 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Req: {ajuan.katalog_inventaris?.nama_barang}</h3>
                      <span className="text-[9px] font-black bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded uppercase tracking-wider transition-colors">Bahan</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Jumlah: <strong>{ajuan.jumlah_diminta} {ajuan.katalog_inventaris?.satuan}</strong></p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">Pemohon: {ajuan.profiles?.nama_lengkap}</p>
                    <InventoryActionButtons id={ajuan.id} peran="host" />
                  </div>
                ))}

                {/* 3b. Validasi Bahan (Pemilik Barang) */}
                {ajuanInventarisOwner?.map((ajuan: any) => (
                  <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-purple-500 dark:border-l-purple-400 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Req: {ajuan.katalog_inventaris?.nama_barang}</h3>
                      <span className="text-[9px] font-black bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-2 py-1 rounded uppercase tracking-wider transition-colors">Stok Saya</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Jumlah: <strong>{ajuan.jumlah_diminta} {ajuan.katalog_inventaris?.satuan}</strong></p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                      Pemohon: <strong>{ajuan.pemohon_id === user.id ? 'Anda Sendiri' : ajuan.profiles?.nama_lengkap}</strong>
                    </p>
                    <InventoryActionButtons id={ajuan.id} peran="pemilik" />
                  </div>
                ))}

                {/* 4. Validasi Lembur */}
                {ajuanLemburHost?.map((ajuan: any) => (
                  <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-amber-400 dark:border-l-amber-500 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Izin Lembur Riset</h3>
                      <span className="text-[9px] font-black bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 px-2 py-1 rounded uppercase tracking-wider transition-colors">Akses</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Tgl: {new Date(ajuan.tanggal_lembur).toLocaleDateString('id-ID')} ({ajuan.waktu_mulai.slice(0,5)} - {ajuan.waktu_selesai.slice(0,5)})</p>
                    <LemburActionButtons id={ajuan.id} peran="host" />
                  </div>
                ))}

                {/* 5. Validasi Perpanjangan */}
                {ajuanPerpanjanganHost?.map((ajuan: any) => (
                  <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-orange-500 dark:border-l-orange-400 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Perpanjangan Riset</h3>
                      <span className="text-[9px] font-black bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 px-2 py-1 rounded uppercase tracking-wider transition-colors">Waktu</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p>
                    <p className="text-[11px] text-orange-600 dark:text-orange-500 font-bold mt-1 transition-colors">Target Baru: {new Date(ajuan.tanggal_berakhir_baru).toLocaleDateString('id-ID')}</p>
                    <PerpanjanganActionButtons id={ajuan.id} peran="host" />
                  </div>
                ))}

                {/* 6. Validasi Bebas Lab */}
                {ajuanBebasLabHost?.map((ajuan: any) => (
                  <div key={ajuan.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm border-l-4 border-l-teal-500 dark:border-l-teal-400 transition-colors duration-300">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm transition-colors">Bebas Laboratorium</h3>
                      <span className="text-[9px] font-black bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 px-2 py-1 rounded uppercase tracking-wider transition-colors">Final</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2 transition-colors">Pemohon: <strong>{ajuan.profiles?.nama_lengkap}</strong></p>
                    <BebasLabActionButtons id={ajuan.id} peran="host" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* KARTU INFO HOST */}
          {!isInternal && (
            <section className="bg-blue-50/50 dark:bg-blue-900/20 p-6 rounded-3xl border border-blue-100 dark:border-blue-900/50 shadow-sm flex items-start gap-4 transition-colors duration-300">
               <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center text-xl shadow-sm border border-blue-100 dark:border-slate-700 shrink-0 transition-colors">🤝</div>
               <div>
                 <h3 className="text-sm font-extrabold text-blue-900 dark:text-blue-400 uppercase tracking-wider mb-1 transition-colors">Informasi Bimbingan</h3>
                 <p className="text-sm text-slate-700 dark:text-slate-300 transition-colors">Host Anda saat ini adalah <strong className="text-blue-700 dark:text-blue-400">{namaHost}</strong>.</p>
                 <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 transition-colors">Seluruh pengajuan alat, bahan, and akses Anda akan divalidasi oleh beliau sebelum disetujui Admin Lab.</p>
               </div>
            </section>
          )}

          {/* JADWAL ALAT AKTIF */}
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-3 transition-colors">
              <span className="w-2 h-7 bg-indigo-600 dark:bg-indigo-500 rounded-full"></span> Jadwal Instrumen Saya
            </h2>
            <div className="space-y-4">
              {jadwalAktif.length > 0 ? jadwalAktif.map((item) => (
                <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors duration-300">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg transition-colors">{item.katalog_alat?.nama_alat}</h3>
                    <CancelButton id={item.id} />
                  </div>
                  <div className="flex flex-col md:flex-row gap-4 mb-5">
                    <div className="flex-1 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 transition-colors">
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1 transition-colors">Waktu Mulai</p>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors">{formatTgl(item.waktu_mulai_rencana)}</p>
                    </div>
                    <div className="flex-1 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50 transition-colors">
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1 transition-colors">Waktu Selesai</p>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors">{formatTgl(item.waktu_selesai_rencana)}</p>
                    </div>
                  </div>
                  <LiveButtons id={item.id} status={item.status_reservasi} mulaiRencana={item.waktu_mulai_rencana} selesaiRencana={item.waktu_selesai_rencana} reservasiFull={item} />
                </div>
              )) : (
                <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-sm transition-colors duration-300">
                  Tidak ada jadwal instrumen mendatang. <br/> <Link href="/" className="text-indigo-600 dark:text-indigo-400 font-bold mt-2 inline-block hover:underline transition-colors">Reservasi Sekarang &rarr;</Link>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ================= KOLOM KANAN (STOK & RIWAYAT) ================= */}
        <div className="lg:col-span-5 flex flex-col gap-10">
          
          {/* STOK INVENTARIS SAYA */}
          {isInternal && (
            <section>
              <div className="flex justify-between items-end mb-6">
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3 transition-colors">
                  <span className="w-2 h-7 bg-emerald-600 dark:bg-emerald-500 rounded-full"></span> Stok Bahan Proyek
                </h2>
              </div>
              
              <StokProyekList myStock={myStock || []} />
            </section>
          )}

          {/* STATUS PENGAJUAN BAHAN SAYA */}
          <section>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-3 transition-colors">
              <span className="w-2 h-7 bg-purple-600 dark:bg-purple-500 rounded-full"></span> Permintaan Bahan Saya
            </h2>
            <div className="space-y-4">
              {myRequests && myRequests.length > 0 ? myRequests.map((req: any) => {

                // --- 1. LOGIKA EKSTRAKSI & FORMAT WA ---
                const namaPemilik = req.katalog_inventaris?.profiles?.nama_lengkap || 'Admin Lab';
                let noWaRaw = req.katalog_inventaris?.profiles?.no_hp || '';
                
                let noWaValid = noWaRaw.replace(/[^0-9]/g, '');
                if (noWaValid.startsWith('0')) {
                  noWaValid = '62' + noWaValid.substring(1);
                } else if (noWaValid.startsWith('+')) {
                  noWaValid = noWaValid.substring(1);
                }
                const noWaFinal = noWaValid || '6281234567890'; 
                // ---------------------------------------

                // --- 2. LOGIKA TRACKER VISUAL ---
                const statusHost = req.persetujuan_host || 'Menunggu';
                const statusPemilik = req.persetujuan_pemilik || 'Menunggu';

                const getStepStyle = (status: string, isNextStepReady: boolean = true) => {
                  if (status === 'Disetujui' || status === 'Tidak Perlu') return { color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30', icon: '✓' };
                  if (status === 'Ditolak') return { color: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-100 dark:bg-rose-900/30', icon: '✕' };
                  if (status === 'Menunggu' && isNextStepReady) return { color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', icon: '⏳' };
                  return { color: 'text-slate-300 dark:text-slate-600', bg: 'bg-slate-100 dark:bg-slate-800', icon: '—' };
                };

                const isHostDone = ['Disetujui', 'Tidak Perlu'].includes(statusHost);
                const stepHost = getStepStyle(statusHost);
                const stepPemilik = getStepStyle(statusPemilik, isHostDone);
                // ---------------------------------------

                return (
                  <div key={req.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col shadow-sm hover:shadow-md transition-all duration-300">
                    
                    {/* BAGIAN ATAS: Info Dasar */}
                    <div className="flex justify-between items-start mb-5">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 transition-colors">{req.katalog_inventaris?.nama_barang}</h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 transition-colors">
                          {req.jumlah_diminta} {req.katalog_inventaris?.satuan} • {new Date(req.created_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <span className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border uppercase tracking-wider shrink-0 ml-3 transition-colors ${
                        req.status_pengajuan === 'Disetujui' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50' :
                        req.status_pengajuan === 'Ditolak' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50'
                      }`}>
                        {req.status_pengajuan}
                      </span>
                    </div>

                    {/* BAGIAN TENGAH: Tracker Visual / Garis Waktu */}
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/50 flex items-center justify-between text-[10px] sm:text-xs transition-colors">
                      
                      {/* Step 1: Diajukan */}
                      <div className="flex flex-col items-center gap-1.5 text-emerald-600 dark:text-emerald-400 w-16 transition-colors">
                        <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center font-bold">✓</div>
                        <span className="font-bold text-center leading-tight">Diajukan</span>
                      </div>

                      <div className={`flex-1 h-1 rounded-full mx-1 transition-colors ${isHostDone ? 'bg-emerald-200 dark:bg-emerald-800' : 'bg-slate-200 dark:bg-slate-700'}`}></div>

                      {/* Step 2: ACC Host */}
                      <div className={`flex flex-col items-center gap-1.5 ${stepHost.color} w-16 transition-colors`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${stepHost.bg}`}>
                          {stepHost.icon}
                        </div>
                        <span className="font-bold text-center leading-tight">ACC<br/>Host</span>
                      </div>

                      <div className={`flex-1 h-1 rounded-full mx-1 transition-colors ${statusPemilik === 'Disetujui' ? 'bg-emerald-200 dark:bg-emerald-800' : 'bg-slate-200 dark:bg-slate-700'}`}></div>

                      {/* Step 3: ACC Pemilik */}
                      <div className={`flex flex-col items-center gap-1.5 ${stepPemilik.color} w-16 transition-colors`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${stepPemilik.bg}`}>
                          {stepPemilik.icon}
                        </div>
                        <span className="font-bold text-center leading-tight">ACC<br/>Pemilik</span>
                      </div>
                    </div>

                    {/* BAGIAN BAWAH: Tombol WA */}
                    {req.status_pengajuan === 'Disetujui' && (
                      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2 transition-colors">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium text-center transition-colors">
                          Hubungi <strong className="text-slate-700 dark:text-slate-300">{namaPemilik}</strong> untuk serah terima bahan:
                        </p>
                        <a 
                          href={`https://wa.me/${noWaFinal}?text=${encodeURIComponent(`Halo Bapak/Ibu ${namaPemilik}, saya ${profile?.nama_lengkap || 'Peneliti'}. Pengajuan bahan *${req.katalog_inventaris?.nama_barang}* sebanyak ${req.jumlah_diminta} ${req.katalog_inventaris?.satuan} telah disetujui. Kapan dan dimana saya bisa mengambilnya?`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 w-full bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-600 dark:hover:bg-emerald-600 text-emerald-700 dark:text-emerald-400 hover:text-white dark:hover:text-white font-bold py-2.5 rounded-xl transition-colors duration-300 border border-emerald-200 dark:border-emerald-900/50 hover:border-transparent text-sm shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                          Chat {namaPemilik.split(' ')[0]} via WA
                        </a>
                      </div>
                    )}

                  </div>
                );
              }) : (
                <p className="text-center py-8 text-sm text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors duration-300">Belum ada riwayat permintaan bahan.</p>
              )}
            </div>
          </section>

          <section className="mt-8">
            <RiwayatAdministrasi userId={user.id} tipeUser={profile?.tipe_user || 'Internal'} />
          </section>

          {/* RIWAYAT INSTRUMEN */}
          <section>
            <h2 className="text-lg font-bold text-slate-400 dark:text-slate-500 mb-4 uppercase tracking-widest text-sm transition-colors">Arsip Instrumen</h2>
            <div className="space-y-3">
              {riwayatAlat.slice(0, 5).map((item) => (
                <div key={item.id} className="bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between items-center grayscale hover:grayscale-0 transition-all duration-300 opacity-70 hover:opacity-100">
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate max-w-[200px] transition-colors">{item.katalog_alat?.nama_alat}</span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md transition-colors">{new Date(item.waktu_mulai_rencana).toLocaleDateString('id-ID')}</span>
                </div>
              ))}
              {riwayatAlat.length === 0 && <p className="text-xs text-slate-400 dark:text-slate-500 italic transition-colors">Belum ada riwayat instrumen.</p>}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}