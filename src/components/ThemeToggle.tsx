// src/components/ThemeToggle.tsx
'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react'; // Menggunakan icon modern

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="w-10 h-10"></div>; // Placeholder agar layout tidak lompat

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="p-2.5 rounded-full bg-slate-200/50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 hover:bg-slate-300/50 dark:hover:bg-slate-700/50 transition-all border border-slate-300 dark:border-slate-700 backdrop-blur-md"
      aria-label="Toggle Dark Mode"
      title="Ganti Tema (Gelap/Terang)"
    >
      {theme === 'dark' ? (
        <Sun className="w-5 h-5 text-amber-400" /> 
      ) : (
        <Moon className="w-5 h-5 text-slate-700" />
      )}
    </button>
  );
}