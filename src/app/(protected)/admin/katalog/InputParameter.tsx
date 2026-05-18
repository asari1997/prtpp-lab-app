// src/app/(protected)/admin/katalog/InputParameter.tsx
'use client';

import { useState } from 'react';

export default function InputParameter({ initialData = [] }: { initialData?: string[] }) {
  const [params, setParams] = useState<string[]>(initialData);

  const addParam = () => setParams([...params, '']);
  const removeParam = (index: number) => setParams(params.filter((_, i) => i !== index));
  const updateParam = (index: number, val: string) => {
    const newParams = [...params];
    newParams[index] = val;
    setParams(newParams);
  };

  return (
    <div className="space-y-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50 transition-colors duration-300">
      <div className="flex justify-between items-center mb-2">
        <label className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase transition-colors">Parameter Logbook</label>
        <button 
          type="button" 
          onClick={addParam} 
          className="text-[10px] font-bold bg-blue-600 dark:bg-blue-600 text-white px-2 py-1 rounded-md hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors shadow-sm"
        >
          + Tambah Parameter
        </button>
      </div>

      {params.map((p, i) => (
        <div key={i} className="flex gap-2">
          <input 
            type="text" 
            value={p} 
            onChange={(e) => updateParam(i, e.target.value)}
            placeholder="Contoh: Suhu (°C) atau Tekanan (Bar)"
            className="flex-1 p-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-300"
          />
          <button 
            type="button" 
            onClick={() => removeParam(i)} 
            className="text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 px-2 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      ))}
      
      {/* Hidden input untuk mengirim data ke Server Action */}
      <input type="hidden" name="parameter_logbook" value={JSON.stringify(params.filter(p => p !== ''))} />
    </div>
  );
}