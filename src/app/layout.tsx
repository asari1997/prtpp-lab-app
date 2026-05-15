// src/app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '../app/globals.css'; // Pastikan ini diimpor untuk styling global
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

// Inisialisasi font Inter
const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'PRTPPLab - Sistem Layanan Lab Terpadu',
  description: 'Sistem Informasi Laboratorium Pusat Riset Teknologi dan Proses Pangan BRIN.',
  icons: {
    icon: 'favicon.ico', // Pastikan favicon.ico ada di public folder
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      {/* TAMBAHKAN suppressHydrationWarning DI SINI */}
      <body 
        className={`${inter.className} bg-slate-50 text-slate-900 antialiased`}
        suppressHydrationWarning={true} 
      >
        <Navbar />
        <main className="min-h-screen">
          {children}
        </main>

        {/* Footer akan otomatis terdorong ke paling bawah */}
        <Footer />
      </body>
    </html>
  );
}