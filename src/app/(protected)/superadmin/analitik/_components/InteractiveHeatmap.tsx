'use client';

import React, { useState } from 'react';
import { Calendar, X, Clock, Info } from 'lucide-react';
import { HeatmapDetailCell } from './types';

interface HeatmapProps {
  heatmap: number[][];
  namaHari: string[];
  labelWaktu: string[];
  labelPeriode: string;
}

export default function InteractiveHeatmap({ heatmap, namaHari, labelWaktu, labelPeriode }: HeatmapProps) {
  const [selectedCell, setSelectedCell] = useState<HeatmapDetailCell | null>(null);
  const maxHeatmapCell = Math.max(...heatmap.flat(), 1);

  return (
    <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
      <div>
        <h2 className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Heatmap Kepadatan Jam Operasional
        </h2>
        <p className="text-xs text-slate-400">Klik pada kotak slot waktu untuk melihat detail estimasi kepadatan sesi ({labelPeriode}).</p>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[360px] space-y-2">
          <div className="grid grid-cols-5 gap-2 text-center text-[10px] font-bold text-slate-400">
            <div>Hari</div>
            {labelWaktu.map((w, i) => <div key={i} title={w}>{w.split(' - ')[0]}</div>)}
          </div>

          {namaHari.map((hari, dIdx) => {
            const isWeekend = dIdx >= 5;

            return (
              <div key={hari} className="grid grid-cols-5 gap-2 items-center">
                <span className={`text-xs font-bold ${isWeekend ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-300'}`}>
                  {hari} {isWeekend && <span className="text-[9px] font-normal italic">(Libur)</span>}
                </span>
                {heatmap[dIdx].map((val, tIdx) => {
                  const intensitas = val / maxHeatmapCell;
                  const bgClass = val === 0 ? 'bg-slate-100 dark:bg-slate-800 text-slate-400' :
                    intensitas < 0.3 ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold' :
                    intensitas < 0.7 ? 'bg-purple-300 dark:bg-purple-800 text-purple-950 dark:text-white font-extrabold' :
                    'bg-purple-600 text-white font-black shadow-md';

                  return (
                    <button
                      key={tIdx}
                      onClick={() => setSelectedCell({ hari, jamBlock: labelWaktu[tIdx], totalSesi: val })}
                      className={`h-10 rounded-xl flex items-center justify-center text-xs transition-all hover:scale-105 hover:ring-2 hover:ring-purple-400 ${bgClass}`}
                    >
                      {val > 0 ? val : '-'}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold pt-4 border-t border-slate-100 dark:border-slate-800">
        <span className="flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Klik sel untuk interaksi modal</span>
        <div className="flex items-center gap-1.5">
          <span>Rendah</span>
          <span className="w-3 h-3 rounded bg-purple-100 dark:bg-purple-950"></span>
          <span className="w-3 h-3 rounded bg-purple-300 dark:bg-purple-800"></span>
          <span className="w-3 h-3 rounded bg-purple-600"></span>
          <span>Tinggi</span>
        </div>
      </div>

      {/* MODAL INTERAKTIF */}
      {selectedCell && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-purple-600 font-bold text-sm">
                <Calendar className="w-4 h-4" />
                <span>Detail Kepadatan Sesi</span>
              </div>
              <button onClick={() => setSelectedCell(null)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-500">Hari Operasional: <strong className="text-slate-800 dark:text-slate-100">{selectedCell.hari}</strong></p>
              <p className="text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Slot Waktu: <strong className="text-slate-800 dark:text-slate-100">{selectedCell.jamBlock}</strong>
              </p>
              <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-2xl border border-purple-100 dark:border-purple-900/40 mt-3">
                <p className="text-[11px] text-purple-700 dark:text-purple-300 font-bold">Total Reservasi Terdaftar:</p>
                <p className="text-2xl font-black text-purple-900 dark:text-purple-100 mt-0.5">{selectedCell.totalSesi} Sesi</p>
              </div>
            </div>

            <button
              onClick={() => setSelectedCell(null)}
              className="w-full py-2 bg-slate-900 dark:bg-slate-800 text-white font-bold rounded-xl text-xs hover:bg-slate-800 dark:hover:bg-slate-700 transition"
            >
              Tutup Detail
            </button>
          </div>
        </div>
      )}
    </section>
  );
}