import type { Metadata, Viewport } from 'next';
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/toast';
import { RoomAmbienceProvider } from '@/components/lumen/RoomAmbienceProvider';
import { PwaInstallProvider } from '@/components/lumen/PwaInstallProvider';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
  display: 'swap',
});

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
    <html
      lang="es"
      className={`${cormorant.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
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
