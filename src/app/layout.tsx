// src/app/layout.tsx
import type { Metadata, Viewport } from 'next'; // <-- PERBAIKAN: Tambahkan import Viewport
import { Inter } from 'next/font/google';
import '../app/globals.css'; 
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { ThemeProvider } from '../components/ThemeProvider'; 

const inter = Inter({ subsets: ['latin'] });

// ========================================================
// TAMBAHAN: Konfigurasi Viewport untuk Tema PWA (Warna Header HP)
// ========================================================
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" }, // bg-slate-50
    { media: "(prefers-color-scheme: dark)", color: "#020617" }, // bg-slate-950
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

// ========================================================
// PERBAIKAN: Daftarkan manifest.json ke dalam Metadata
// ========================================================
export const metadata: Metadata = {
  title: 'PRTPPLab - Sistem Layanan Lab Terpadu',
  description: 'Sistem Informasi Laboratorium Pusat Riset Teknologi dan Proses Pangan BRIN.',
  icons: {
    icon: '/favicon.ico', 
  },
  manifest: '/manifest.json', // <-- BARIS INI PENTING UNTUK PWA
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    /* suppressHydrationWarning ditambahkan di tag html untuk menghindari error tema saat load awal */
    <html lang="id" suppressHydrationWarning>
      <body 
        /* Tambahkan kelas dark: untuk menentukan warna default saat mode gelap aktif */
        className={`${inter.className} bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased transition-colors duration-300`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Navbar />
          <main className="min-h-screen">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}