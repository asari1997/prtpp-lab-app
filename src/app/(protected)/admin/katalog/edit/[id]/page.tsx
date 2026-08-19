// src/app/(protected)/admin/katalog/edit/[id]/page.tsx
import { createClient } from '../../../../../../lib/supabase/server';
import { notFound } from 'next/navigation';
import AlatForm from '../../AlatForm';

export default async function EditAlatPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { id } = await params;

  // 1. Ambil data spesifik alat
  const { data: alat } = await supabase.from('katalog_alat').select('*').eq('id', id).single();
  if (!alat) notFound();

  // =========================================================================
  // PERBAIKAN: Parsing `parameter_logbook` menjadi Array murni
  // Mencegah parameter hilang saat diedit karena salah baca tipe data (String/JSONB)
  // =========================================================================
  let parsedParams: string[] = [];
  if (alat.parameter_logbook) {
    if (Array.isArray(alat.parameter_logbook)) {
      parsedParams = alat.parameter_logbook;
    } else if (typeof alat.parameter_logbook === 'string' && alat.parameter_logbook.trim() !== '') {
      try {
        const parsed = JSON.parse(alat.parameter_logbook);
        parsedParams = Array.isArray(parsed) ? parsed : [parsed.toString()];
      } catch {
        parsedParams = alat.parameter_logbook.split(',').map((s: string) => s.trim());
      }
    } else if (typeof alat.parameter_logbook === 'object') {
      parsedParams = Object.values(alat.parameter_logbook).map(String);
    }
  }
  
  // Timpa properti dengan array yang sudah bersih dari elemen kosong
  alat.parameter_logbook = parsedParams.filter(p => p && p.trim() !== '');

  // 2. Ambil opsi Master Data
  const { data: masterData } = await supabase.from('master_data').select('*').eq('is_aktif', true);
  const opsiKategori = masterData?.filter(d => d.kategori === 'KATEGORI_ALAT').map(d => d.nilai) || [];
  const opsiLokasi = masterData?.filter(d => d.kategori === 'LOKASI_LAB').map(d => d.nilai) || [];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 transition-colors duration-300">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">Edit Instrumen</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 transition-colors">Perbarui informasi untuk {alat.nama_alat}.</p>
      </div>
      
      {/* Oper props opsi beserta initialData yang sudah difilter */}
      <AlatForm initialData={alat} id={id} opsiKategori={opsiKategori} opsiLokasi={opsiLokasi} />
    </div>
  );
}