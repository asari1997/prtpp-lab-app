// src/app/layout.tsx
import type { Metadata, Viewport } from 'next'; 
import { Inter } from 'next/font/google';
import '../app/globals.css'; 
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { ThemeProvider } from '../components/ThemeProvider'; 
import OrnamenHUTRI from '../components/OrnamenHUTRI';
import FloatingContact from '../components/FloatingContact';

const inter = Inter({ subsets: ['latin'] });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" }, 
    { media: "(prefers-color-scheme: dark)", color: "#020617" }, 
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

// ========================================================
// PERBAIKAN: Tambahkan konfigurasi Apple Web App dan ikon seluler
// ========================================================
export const metadata: Metadata = {
  title: 'ORPPLabGK - Sistem Layanan Lab Terpadu',
  description: 'Sistem Informasi Laboratorium Pusat Riset Teknologi dan Proses Pangan BRIN.',
  manifest: '/manifest.json', 
  icons: {
    icon: '/favicon.ico', 
    apple: '/icons/icon-192x192.png', // <-- WAJIB: Pancingan agar logo muncul di HP
  },
  appleWebApp: {                      // <-- WAJIB: Memaksa HP mengenali ini sebagai aplikasi
    capable: true,
    statusBarStyle: 'default',
    title: 'ORPPLabGK',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body 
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
          <OrnamenHUTRI />
          <main className="min-h-screen">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
        <FloatingContact />
      </body>
    </html>
  );
}