'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitLembur } from '../../../../lib/actions/layanan';
import { Search, Loader2, X } from 'lucide-react';

interface UserProfile {
  id: string;
  nama_lengkap: string;
  nip?: string;
  nim_nik?: string;
  no_hp?: string;
  tipe_user?: string;
}

export default function PengajuanLemburPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [today, setToday] = useState('');
  const router = useRouter();

  // Reference untuk Click Outside
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // State Search User Dinamis
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeSearchIndex, setActiveSearchIndex] = useState<{ type: 'mhs' | 'pnd'; idx: number } | null>(null);

  // State Form Dinamis
  const [labs, setLabs] = useState<string>(['']);
  const [mahasiswa, setMahasiswa] = useState<{ nama: string; nim: string; no_hp: string }[]>([]);
  const [pendamping, setPendamping] = useState<{ nama: string; nip: string; no_hp: string }[]>([]);

  useEffect(() => {
    setIsMounted(true);
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .split('T')[0];
    setToday(localDate);
  }, []);

  // EVENT LISTENER: TUTUP POPUP SAAT KLIK DI LUAR KOLOM PENCARIAN
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setActiveSearchIndex(null);
        setSearchResults([]);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch Live Search User Khusus per Tipe
  useEffect(() => {
    if (!activeSearchIndex) return;

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const userType = activeSearchIndex.type === 'mhs' ? 'eksternal' : 'internal';
        const res = await fetch(
          `/api/users/search?q=${encodeURIComponent(searchQuery)}&type=${userType}`
        );
        const json = await res.json();
        if (json.success) setSearchResults(json.data);
      } catch (err) {
        console.error('Gagal mencari user:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, activeSearchIndex]);

  // Handlers Lab
  const addLab = () => setLabs([...labs, '']);
  const updateLab = (idx: number, val: string) => {
    const newLabs = [...labs];
    newLabs[idx] = val;
    setLabs(newLabs);
  };
  const removeLab = (idx: number) => setLabs(labs.filter((_, i) => i !== idx));

  // Handlers Mahasiswa
  const addMahasiswa = () => setMahasiswa([...mahasiswa, { nama: '', nim: '', no_hp: '' }]);
  const updateMahasiswa = (idx: number, field: string, val: string) => {
    const newMhs = [...mahasiswa];
    newMhs[idx] = { ...newMhs[idx], [field]: val };
    setMahasiswa(newMhs);
  };
  const removeMahasiswa = (idx: number) => setMahasiswa(mahasiswa.filter((_, i) => i !== idx));

  // Handlers Pendamping
  const addPendamping = () => setPendamping([...pendamping, { nama: '', nip: '', no_hp: '' }]);
  const updatePendamping = (idx: number, field: string, val: string) => {
    const newPnd = [...pendamping];
    newPnd[idx] = { ...newPnd[idx], [field]: val };
    setPendamping(newPnd);
  };
  const removePendamping = (idx: number) => setPendamping(pendamping.filter((_, i) => i !== idx));

  // Pilih User dari Hasil Search
  const selectUser = (user: UserProfile) => {
    if (!activeSearchIndex) return;

    if (activeSearchIndex.type === 'mhs') {
      const newMhs = [...mahasiswa];
      newMhs[activeSearchIndex.idx] = {
        nama: user.nama_lengkap || '',
        nim: user.nim_nik || user.nip || '-',
        no_hp: user.no_hp || '-'
      };
      setMahasiswa(newMhs);
    } else {
      const newPnd = [...pendamping];
      newPnd[activeSearchIndex.idx] = {
        nama: user.nama_lengkap || '',
        nip: user.nip || user.nim_nik || '-',
        no_hp: user.no_hp || '-'
      };
      setPendamping(newPnd);
    }

    // Reset Search
    setActiveSearchIndex(null);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validMahasiswa = mahasiswa.filter(m => m.nama.trim() !== '');
    const validPendamping = pendamping.filter(p => p.nama.trim() !== '');

    if (validMahasiswa.length === 0 && validPendamping.length === 0) {
      alert('⚠️ Sesuai standar K3 laboratorium, periset tidak diperbolehkan lembur sendirian. Harap tambahkan minimal 1 Anggota Mahasiswa ATAU 1 Pendamping Lab.');
      return;
    }

    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    formData.set('daftar_lab', JSON.stringify(labs.filter(l => l.trim() !== '')));
    formData.set('daftar_mahasiswa', JSON.stringify(validMahasiswa));
    formData.set('daftar_pendamping', JSON.stringify(validPendamping));

    const result = await submitLembur(formData);

    if (result.success) {
      alert('Pengajuan izin lembur F-BRIN-02-02 berhasil dikirim.');
      router.push('/dashboard');
    } else {
      alert(result.message);
      setIsSubmitting(false);
    }
  };

  if (!isMounted) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 animate-pulse h-[600px]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 transition-colors duration-300">
      <Link href="/layanan" className="text-sm font-bold text-amber-600 dark:text-amber-400 hover:underline mb-6 inline-block">
        &larr; Kembali ke Layanan
      </Link>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-amber-200 dark:border-amber-900/50 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 to-orange-400"></div>

        <div className="mb-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <span className="text-[10px] font-black bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-md uppercase tracking-wider">Form F-BRIN-02-02</span>
          <h1 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-2">Permohonan Izin Lembur Fasilitas Lab</h1>
          <p className="text-slate-500 text-xs mt-1">Pengajuan penggunaan laboratorium / workshop di luar jam kerja resmi.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* JUDUL PENELITIAN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Judul Penelitian <span className="text-rose-500">*</span></label>
            <input type="text" name="judul_penelitian" required placeholder="Judul riset / kegiatan..." className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-sm outline-none focus:ring-2 focus:ring-amber-400" />
          </div>

          {/* DAFTAR LABORATORIUM */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Laboratorium Yang Dipakai <span className="text-rose-500">*</span></label>
              <button type="button" onClick={addLab} className="text-xs font-bold text-amber-600 hover:underline">+ Tambah Lab</button>
            </div>
            {labs.map((lab, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input type="text" value={lab} onChange={(e) => updateLab(idx, e.target.value)} required placeholder={`Laboratorium ${idx + 1}`} className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-sm outline-none" />
                {labs.length > 1 && <button type="button" onClick={() => removeLab(idx)} className="text-rose-500 text-xs font-bold px-2">Hapus</button>}
              </div>
            ))}
          </div>

          {/* JADWAL */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Hari / Tanggal <span className="text-rose-500">*</span></label>
              <input type="date" name="tanggal_lembur" min={today} required className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pukul Mulai <span className="text-rose-500">*</span></label>
              <input type="time" name="waktu_mulai" defaultValue="16:00" required className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pukul Selesai <span className="text-rose-500">*</span></label>
              <input type="time" name="waktu_selesai" defaultValue="20:00" required className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-xs" />
            </div>
          </div>

          {/* HINT K3 PERSYARATAN LEMBUR */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <span>🛡️</span>
            <span><strong>Ketentuan K3:</strong> Wajib menambahkan minimal 1 Mahasiswa ATAU 1 Periset Pendamping/Pengelola Lab.</span>
          </div>

          {/* DAFTAR MAHASISWA (KHUSUS EKSTERNAL) */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Mahasiswa/Bimbingan yang Mengikuti</label>
              <button type="button" onClick={addMahasiswa} className="text-xs font-bold text-indigo-600 hover:underline">+ Tambah Mahasiswa</button>
            </div>

            {mahasiswa.length === 0 && (
              <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                Belum ada mahasiswa/bimbingan ditambahkan. Klik "+ Tambah Mahasiswa" jika ada.
              </p>
            )}

            {mahasiswa.map((m, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="relative" ref={activeSearchIndex?.type === 'mhs' && activeSearchIndex.idx === idx ? searchContainerRef : null}>
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama/NIM mahasiswa atau bimbingan..."
                      value={activeSearchIndex?.type === 'mhs' && activeSearchIndex.idx === idx ? searchQuery : ''}
                      onFocus={() => {
                        setActiveSearchIndex({ type: 'mhs', idx });
                        setSearchQuery('');
                      }}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs bg-transparent outline-none text-slate-800 dark:text-slate-200"
                    />
                    {isSearching && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />}
                    {activeSearchIndex?.type === 'mhs' && activeSearchIndex.idx === idx && (
                      <button
                        type="button"
                        onClick={() => { setActiveSearchIndex(null); setSearchResults([]); }}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* POPUP HASIL MAHASISWA EKSTERNAL */}
                  {activeSearchIndex?.type === 'mhs' && activeSearchIndex.idx === idx && searchResults.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-h-52 overflow-y-auto text-xs divide-y divide-slate-100 dark:divide-slate-800">
                      {searchResults.map(u => (
                        <div
                          key={u.id}
                          onClick={() => selectUser(u)}
                          className="p-2.5 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer transition flex justify-between items-center"
                        >
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">{u.nama_lengkap}</p>
                            <p className="text-[10px] text-slate-400">{u.nim_nik || 'NIM -'} • <span className="text-amber-600 font-bold">{u.tipe_user}</span></p>
                          </div>
                          <span className="text-[10px] text-amber-600 font-bold bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded">Pilih</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" placeholder="Nama Mahasiswa" value={m.nama} onChange={(e) => updateMahasiswa(idx, 'nama', e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                  <input type="text" placeholder="NIM / NIK" value={m.nim} onChange={(e) => updateMahasiswa(idx, 'nim', e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                  <div className="flex gap-1">
                    <input type="text" placeholder="No WhatsApp" value={m.no_hp} onChange={(e) => updateMahasiswa(idx, 'no_hp', e.target.value)} className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                    <button type="button" onClick={() => removeMahasiswa(idx)} className="text-rose-500 text-xs font-bold px-2">✕</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* DAFTAR PENDAMPING (KHUSUS INTERNAL) */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Periset Pendamping/Pengelola Lab</label>
                <p className="text-[10px] text-slate-400">*Khusus Sivitas / Periset BRIN atau pengelola lab jika diperlukan</p>
              </div>
              <button type="button" onClick={addPendamping} className="text-xs font-bold text-emerald-600 hover:underline">+ Tambah Pendamping</button>
            </div>

            {pendamping.length === 0 && (
              <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                Belum ada periset pendamping/pengelola ditambahkan.
              </p>
            )}

            {pendamping.map((p, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="relative" ref={activeSearchIndex?.type === 'pnd' && activeSearchIndex.idx === idx ? searchContainerRef : null}>
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama/NIP periset internal BRIN..."
                      value={activeSearchIndex?.type === 'pnd' && activeSearchIndex.idx === idx ? searchQuery : ''}
                      onFocus={() => {
                        setActiveSearchIndex({ type: 'pnd', idx });
                        setSearchQuery('');
                      }}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs bg-transparent outline-none text-slate-800 dark:text-slate-200"
                    />
                    {isSearching && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />}
                    {activeSearchIndex?.type === 'pnd' && activeSearchIndex.idx === idx && (
                      <button
                        type="button"
                        onClick={() => { setActiveSearchIndex(null); setSearchResults([]); }}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* POPUP HASIL PENDAMPING INTERNAL */}
                  {activeSearchIndex?.type === 'pnd' && activeSearchIndex.idx === idx && searchResults.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-h-52 overflow-y-auto text-xs divide-y divide-slate-100 dark:divide-slate-800">
                      {searchResults.map(u => (
                        <div
                          key={u.id}
                          onClick={() => selectUser(u)}
                          className="p-2.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition flex justify-between items-center"
                        >
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">{u.nama_lengkap}</p>
                            <p className="text-[10px] text-slate-400">{u.nip || 'NIP -'} • <span className="text-emerald-600 font-bold">{u.tipe_user}</span></p>
                          </div>
                          <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded">Pilih</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" placeholder="Nama Pendamping" value={p.nama} onChange={(e) => updatePendamping(idx, 'nama', e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                  <input type="text" placeholder="NIP" value={p.nip} onChange={(e) => updatePendamping(idx, 'nip', e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                  <div className="flex gap-1">
                    <input type="text" placeholder="No WhatsApp" value={p.no_hp} onChange={(e) => updatePendamping(idx, 'no_hp', e.target.value)} className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                    <button type="button" onClick={() => removeMahasiswa(idx)} className="text-rose-500 text-xs font-bold px-2">✕</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ALASAN LEMBUR */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Alasan Lembur <span className="text-rose-500">*</span></label>
            <textarea name="tujuan_lembur" rows={3} required placeholder="Jelaskan alasan keperluan lembur..." className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-xs outline-none focus:ring-2 focus:ring-amber-400 resize-none"></textarea>
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3.5 rounded-xl transition shadow-md disabled:opacity-50 cursor-pointer">
            {isSubmitting ? 'Mengirim Form F-BRIN-02-02...' : 'Kirim Pengajuan Izin Lembur'}
          </button>
        </form>
      </div>
    </div>
  );
}