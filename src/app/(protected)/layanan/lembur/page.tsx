'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { submitLembur } from '../../../../lib/actions/layanan';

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

  // Master List User dari Database untuk Autocomplete
  const [dbUsers, setDbUsers] = useState<UserProfile[]>([]);

  // State Form Dinamis (Dimulai dengan array kosong agar opsional diisi)
  const [labs, setLabs] = useState<string>(['']);
  const [mahasiswa, setMahasiswa] = useState<{ nama: string; nim: string; no_hp: string }[]>([]);
  const [pendamping, setPendamping] = useState<{ nama: string; nip: string; no_hp: string }[]>([]);

  // Hindari Hydration Mismatch dengan mengeset tanggal & mounting di client
  useEffect(() => {
    setIsMounted(true);
    
    // Ambil tanggal lokal browser (WIB)
    const now = new Date();
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .split('T')[0];
    setToday(localDate);

    // Fetch daftar user
    async function loadUsers() {
      try {
        const res = await fetch('/api/users/search?q=');
        const json = await res.json();
        if (json.success) setDbUsers(json.data);
      } catch (err) {
        console.error('Gagal mengambil data user:', err);
      }
    }
    loadUsers();
  }, []);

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
  const selectMahasiswaFromDb = (idx: number, userId: string) => {
    const selected = dbUsers.find(u => u.id === userId);
    if (!selected) return;

    const newMhs = [...mahasiswa];
    newMhs[idx] = {
      nama: selected.nama_lengkap || '',
      nim: selected.nim_nik || selected.nip || '-',
      no_hp: selected.no_hp || '-'
    };
    setMahasiswa(newMhs);
  };
  const updateMahasiswa = (idx: number, field: string, val: string) => {
    const newMhs = [...mahasiswa];
    newMhs[idx] = { ...newMhs[idx], [field]: val };
    setMahasiswa(newMhs);
  };
  const removeMahasiswa = (idx: number) => setMahasiswa(mahasiswa.filter((_, i) => i !== idx));

  // Handlers Pendamping
  const addPendamping = () => setPendamping([...pendamping, { nama: '', nip: '', no_hp: '' }]);
  const selectPendampingFromDb = (idx: number, userId: string) => {
    const selected = dbUsers.find(u => u.id === userId);
    if (!selected) return;

    const newPnd = [...pendamping];
    newPnd[idx] = {
      nama: selected.nama_lengkap || '',
      nip: selected.nip || selected.nim_nik || '-',
      no_hp: selected.no_hp || '-'
    };
    setPendamping(newPnd);
  };
  const updatePendamping = (idx: number, field: string, val: string) => {
    const newPnd = [...pendamping];
    newPnd[idx] = { ...newPnd[idx], [field]: val };
    setPendamping(newPnd);
  };
  const removePendamping = (idx: number) => setPendamping(pendamping.filter((_, i) => i !== idx));

  // Pemisahan User Berdasarkan Tipe
  const userEksternal = dbUsers.filter(u => {
    const tipe = (u.tipe_user || '').toLowerCase();
    return tipe.includes('eksternal') || tipe.includes('mahasiswa');
  });

  const userInternal = dbUsers.filter(u => {
    const tipe = (u.tipe_user || '').toLowerCase();
    return !tipe.includes('eksternal') && !tipe.includes('mahasiswa');
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Filter daftar terisi
    const validMahasiswa = mahasiswa.filter(m => m.nama.trim() !== '');
    const validPendamping = pendamping.filter(p => p.nama.trim() !== '');

    // ATURAN KESELAMATAN K3: Tidak boleh lembur sendirian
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
            <span><strong>Ketentuan K3:</strong> Wajib menambahkan minimal 1 Mahasiswa ATAU 1 Periset Pendamping atau Pengelola Lab jika diperlukan di bawah ini (tidak diperbolehkan berada di lab sendirian).</span>
          </div>

          {/* DAFTAR MAHASISWA (HANYA MENAMPILKAN EKSTERNAL / MAHASISWA) */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Anggota Mahasiswa yang Mengikuti</label>
              <button type="button" onClick={addMahasiswa} className="text-xs font-bold text-indigo-600 hover:underline">+ Tambah Mahasiswa</button>
            </div>

            {mahasiswa.length === 0 && (
              <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                Belum ada mahasiswa ditambahkan. Klik tombol di atas jika ada mahasiswa yang mendampingi.
              </p>
            )}

            {mahasiswa.map((m, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <select 
                  onChange={(e) => selectMahasiswaFromDb(idx, e.target.value)} 
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950 font-medium text-slate-800 dark:text-slate-200"
                >
                  <option value="">-- Pilih dari Database Mahasiswa / Eksternal --</option>
                  <optgroup label="User Eksternal / Mahasiswa">
                    {userEksternal.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.nama_lengkap} ({u.nim_nik || u.nip || 'NIM -'})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="User Lainnya">
                    {userInternal.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.nama_lengkap} ({u.nip || 'NIP -'})
                      </option>
                    ))}
                  </optgroup>
                </select>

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

          {/* DAFTAR PENDAMPING (HANYA MENAMPILKAN INTERNAL / SIVITAS BRIN) */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Pendamping dari Pengelola Lab</label>
                <p className="text-[10px] text-slate-400">*Sivitas/Periset BRIN pengelola kawasan</p>
              </div>
              <button type="button" onClick={addPendamping} className="text-xs font-bold text-emerald-600 hover:underline">+ Tambah Pendamping</button>
            </div>

            {pendamping.length === 0 && (
              <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                Belum ada periset pendamping atau pengelola lab ditambahkan.
              </p>
            )}

            {pendamping.map((p, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <select 
                  onChange={(e) => selectPendampingFromDb(idx, e.target.value)} 
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950 font-medium text-slate-800 dark:text-slate-200"
                >
                  <option value="">-- Pilih dari Database Sivitas / Periset BRIN --</option>
                  <optgroup label="Sivitas / Periset Internal BRIN">
                    {userInternal.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.nama_lengkap} ({u.nip || u.nim_nik || 'NIP -'})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="User Lainnya">
                    {userEksternal.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.nama_lengkap} ({u.nim_nik || 'ID -'})
                      </option>
                    ))}
                  </optgroup>
                </select>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" placeholder="Nama Pendamping" value={p.nama} onChange={(e) => updatePendamping(idx, 'nama', e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                  <input type="text" placeholder="NIP" value={p.nip} onChange={(e) => updatePendamping(idx, 'nip', e.target.value)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                  <div className="flex gap-1">
                    <input type="text" placeholder="No WhatsApp" value={p.no_hp} onChange={(e) => updatePendamping(idx, 'no_hp', e.target.value)} className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs dark:bg-slate-950" />
                    <button type="button" onClick={() => removePendamping(idx)} className="text-rose-500 text-xs font-bold px-2">✕</button>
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