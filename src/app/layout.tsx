import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ui/toast';
import { RoomAmbienceProvider } from '@/components/lumen/RoomAmbienceProvider';
import { PwaInstallProvider } from '@/components/lumen/PwaInstallProvider';

export const viewport: Viewport = {
  themeColor: '#100D0A',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Biblioteca — Santuario Editorial & Audiolibro Óptico',
  description:
    'Biblioteca Editorial y Audiolibro con Foco Óptico renglón por renglón, ingesta fraccionada de PDFs pesados, cuatro pieles literarias calibradas y descarga en PDF con diseño editorial.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Biblioteca',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="selection:bg-[#D86928]/35 selection:text-[#F4EFE6]">
        <ToastProvider>
          <RoomAmbienceProvider>
            <PwaInstallProvider>{children}</PwaInstallProvider>
          </RoomAmbienceProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
