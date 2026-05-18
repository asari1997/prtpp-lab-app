// src/components/layout/FilterBar.tsx
'use client';

interface FilterBarProps {
  categories: string[];
  locations: string[];
  activeCategory: string;
  setActiveCategory: (category: string) => void;
  activeLocation: string;
  setActiveLocation: (location: string) => void;
}

export default function FilterBar({ 
  categories,
  locations,
  activeCategory, 
  setActiveCategory, 
  activeLocation, 
  setActiveLocation,
}: FilterBarProps) {
  
  return (
    <div className="max-w-7xl mx-auto px-4 mb-8 space-y-6">
      {/* Kontainer Utama */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6 bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 transition-colors duration-300">
        
        {/* Filter Kategori (Dropdown) */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap transition-colors">Kategori:</span>
          <select 
            value={activeCategory}
            onChange={(e) => setActiveCategory(e.target.value)}
            className="w-full md:w-48 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-sm font-medium rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block p-2.5 outline-none cursor-pointer transition-colors duration-300"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Garis Pemisah untuk Desktop */}
        <div className="hidden md:block w-px h-8 bg-slate-200 dark:bg-slate-800 transition-colors duration-300"></div>

        {/* Filter Lokasi (Pill Buttons) */}
        <div className="flex items-center gap-3 w-full overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors">
            Lokasi:
          </span>
          <div className="flex gap-2">
            {locations.map((loc) => (
              <button
                key={loc}
                onClick={() => setActiveLocation(loc)}
                className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 border whitespace-nowrap ${
                  activeLocation === loc 
                  ? 'bg-blue-600 dark:bg-blue-500 text-white border-blue-600 dark:border-blue-500 shadow-md' 
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-slate-600 hover:bg-blue-50 dark:hover:bg-slate-800'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}