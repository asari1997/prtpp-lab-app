'use client';

import React from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { Users, ShieldCheck, UserCheck, Clock, UserX } from 'lucide-react';
import { StatusAkunStat, RoleUserStat } from './types';

interface UserDistributionProps {
  statusData: StatusAkunStat[];
  roleData: RoleUserStat[];
  totalUsers: number;
  pendingCount: number;
}

export default function UserDistributionCharts({
  statusData,
  roleData,
  totalUsers,
  pendingCount
}: UserDistributionProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* DONUT CHART: DISTRIBUSI STATUS AKUN */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Distribusi Status Akun Pengguna
            </h3>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 flex items-center gap-1 animate-pulse">
                <Clock className="w-3 h-3" /> {pendingCount} Perlu ACC
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">Rasio status verifikasi akun pengguna di database.</p>
        </div>

        <div className="h-64 w-full my-2">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-status-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700">
                        <p className="font-bold">{d.name}: <span className="font-black" style={{ color: d.color }}>{d.value} User</span></p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
          <span>Total Terdaftar: <strong className="text-slate-800 dark:text-slate-200">{totalUsers} User</strong></span>
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Otorisasi User Terintegrasi</span>
        </div>
      </div>

      {/* BAR CHART: PROPORSI HAK AKSES / ROLE */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            Proporsi Hak Akses (Role System)
          </h3>
          <p className="text-xs text-slate-400">Jumlah pengguna berdasarkan hirarki wewenang sistem.</p>
        </div>

        <div className="h-64 w-full my-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={roleData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.15} />
              <XAxis dataKey="role" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs shadow-xl border border-slate-700">
                        <p className="font-bold">Role {d.role}: <span className="text-purple-400 font-black">{d.jumlah} Pengguna</span></p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="jumlah" fill="#8b5cf6" radius={[8, 8, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
          <span>Tipe Akses Utama</span>
          <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">Superadmin • Admin • Periset</span>
        </div>
      </div>

    </div>
  );
}