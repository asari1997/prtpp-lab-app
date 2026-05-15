// src/components/ExportCSVButton.tsx
'use client';

export default function ExportCSVButton({ data, filename, label = 'Ekspor CSV' }: { data: any[], filename: string, label?: string }) {
  const handleExport = () => {
    if (!data || data.length === 0) return alert('Tidak ada data untuk diekspor.');

    // 1. Ambil header (kunci dari objek pertama)
    const headers = Object.keys(data[0]);
    
    // 2. Petakan data menjadi baris CSV
    const csvRows = data.map(row => {
      return headers.map(header => {
        let cell = row[header] === null || row[header] === undefined ? '' : row[header];
        // Hilangkan koma dan kutip agar format CSV tidak rusak
        cell = String(cell).replace(/"/g, '""');
        return `"${cell}"`;
      }).join(',');
    });

    // 3. Gabungkan Header dan Baris
    const csvContent = [headers.join(','), ...csvRows].join('\n');

    // 4. Buat file Blob dan unduh otomatis
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <button 
      onClick={handleExport}
      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-xl text-sm transition shadow-sm flex items-center gap-2"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
      {label}
    </button>
  );
}