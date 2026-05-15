import { createClient } from '../../../../../lib/supabase/server'; // Sesuaikan kedalaman path
import AlatForm from '../AlatForm';

export default async function TambahAlatPage() {
  const supabase = await createClient();
  
  // Ambil opsi Master Data
  const { data: masterData } = await supabase.from('master_data').select('*').eq('is_aktif', true);
  const opsiKategori = masterData?.filter(d => d.kategori === 'KATEGORI_ALAT').map(d => d.nilai) || [];
  const opsiLokasi = masterData?.filter(d => d.kategori === 'LOKASI_LAB').map(d => d.nilai) || [];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Tambah Instrumen</h1>
        <p className="text-slate-500 mt-1">Masukkan detail alat baru untuk ditambahkan ke katalog publik.</p>
      </div>
      
      {/* Oper props opsi ke form */}
      <AlatForm opsiKategori={opsiKategori} opsiLokasi={opsiLokasi} />
    </div>
  );
}