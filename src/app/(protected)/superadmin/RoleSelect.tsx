// src/app/(protected)/superadmin/RoleSelect.tsx
'use client';

import { useTransition } from 'react';
import { updateUserRole } from '../../../lib/actions/admin';

export default function RoleSelect({ userId, currentRole, isSelf }: { userId: string, currentRole: string, isSelf: boolean }) {
  const [isPending, startTransition] = useTransition();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRole = e.target.value;
    if (isSelf && newRole !== 'superadmin') {
      const yakin = confirm("PERINGATAN: Anda akan mencabut hak Superadmin dari akun Anda sendiri. Anda akan kehilangan akses ke halaman ini. Lanjutkan?");
      if (!yakin) return;
    }

    startTransition(async () => {
      const result = await updateUserRole(userId, newRole);
      if (result && !result.success) {
        alert(result.message);
      }
    });
  };

  return (
    <div className="relative">
      <select
        value={currentRole}
        onChange={handleChange}
        disabled={isPending}
        className={`appearance-none w-full pl-3 pr-8 py-1.5 text-xs font-bold rounded-lg border outline-none transition cursor-pointer disabled:opacity-50 ${
          currentRole === 'superadmin' ? 'bg-purple-50 text-purple-700 border-purple-200' :
          currentRole === 'admin' ? 'bg-blue-50 text-blue-700 border-blue-200' :
          'bg-slate-50 text-slate-600 border-slate-200'
        }`}
      >
        <option value="user">User (Peneliti)</option>
        <option value="admin">Admin Lab</option>
        <option value="superadmin">Superadmin</option>
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
        <svg className="fill-current h-3 w-3" viewBox="0 0 20 20">
          <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
        </svg>
      </div>
      {isPending && <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-slate-400 border-t-transparent animate-spin"></div>}
    </div>
  );
}