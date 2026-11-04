'use client';

import React, { useState, useMemo } from 'react';
import { Search, Package, ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { BurnRateItem } from './types';

interface BurnRateProps {
  fullBurnRateList: BurnRateItem[];
  totalBurnRateItems: number;
  period: string;
  labelPeriode: string;
}

export default function BurnRateInventorySection({ fullBurnRateList, totalBurnRateItems, period, labelPeriode }: BurnRateProps) {
  const [searchInventaris, setSearchInventaris] = useState('');
  const [filterStok, setFilterStok] = useState<'ALL' | 'KRITIS' | 'AMAN'>('ALL');

  const filteredItems = useMemo(() => {
    return fullBurnRateList.filter(item => {
      const matchSearch = item.nama.toLowerCase().includes(searchInventaris.toLowerCase());
      const isKritis = item.estimasiHariHabis <= 14;
      const matchStatus = filterStok === 'ALL' || (filterStok === 'KRITIS' ? isKritis : !isKritis);
      return matchSearch && matchStatus;
    });
  }, [fullBurnRateList, searchInventaris, filterStok]);

  return (
    <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> Estimasi Logistik Bahan Lab (Burn Rate)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Prediksi hari sisa stok berdasarkan laju konsumsi riil ({labelPeriode}).</p>
        </div>

        {/* SEARCH & FILTER */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama bahan..."
              value={searchInventaris}
              onChange={(e) => setSearchInventaris(e.target.value)}
              className="w-full pl-8 pr-3 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="flex border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 bg-slate-50 dark:bg-slate-800 text-xs">
            <button
              onClick={() => setFilterStok('ALL')}
              className={`px-2.5 py-1 font-bold rounded-lg ${filterStok === 'ALL' ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm' : 'text-slate-500'}`}
            >
              Semua
            </button>
            <button
              onClick={() => setFilterStok('KRITIS')}
              className={`px-2.5 py-1 font-bold rounded-lg ${filterStok === 'KRITIS' ? 'bg-rose-500 text-white' : 'text-rose-500'}`}
            >
              Kritis (&lt;14 Hari)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.slice(0, 9).map((b, idx) => {
          const isKritis = b.estimasiHariHabis <= 14;
          const isPeringatan = b.estimasiHariHabis > 14 && b.estimasiHariHabis <= 30;

          return (
            <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex flex-col justify-between space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">{b.nama}</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Sisa Stok: <strong className="text-slate-700 dark:text-slate-300">{b.stokSisa} {b.satuan}</strong></p>
                </div>
                <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase ${
                  isKritis ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                  isPeringatan ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                }`}>
                  {b.estimasiHariHabis === 999 ? 'Stok Aman' : `~ ${b.estimasiHariHabis} Hari Lagi`}
                </span>
              </div>

              <div className="text-[11px] text-slate-500 flex justify-between border-t border-slate-200 dark:border-slate-700/60 pt-2">
                <span>Konsumsi: <strong>{b.totalDipakai} {b.satuan}</strong></span>
                <span>Laju: <strong>{b.lajuHarian.toFixed(1)} {b.satuan}</strong>/hari</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}