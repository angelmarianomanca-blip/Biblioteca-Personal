'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaInstallContextValue {
  canInstallNative: boolean;
  isInstalled: boolean;
  triggerInstall: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue>({
  canInstallNative: false,
  isInstalled: false,
  triggerInstall: () => {},
});

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    ) {
      setIsInstalled(true);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      showToast('Biblioteca instalada en tu dispositivo.', 'accent');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [showToast]);

  const triggerInstall = useCallback(() => {
    if (isInstalled) {
      showToast('Biblioteca ya está instalada en tu dispositivo.');
      return;
    }

    if (deferredPrompt) {
      void deferredPrompt.prompt().then(async () => {
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      });
      return;
    }

    setGuideOpen(true);
  }, [deferredPrompt, isInstalled, showToast]);

  return (
    <PwaInstallContext.Provider
      value={{
        canInstallNative: Boolean(deferredPrompt),
        isInstalled,
        triggerInstall,
      }}
    >
      {children}

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
              APLICACIÓN MÓVIL (PWA)
            </p>
            <DialogTitle>Descargar en tu celular</DialogTitle>
          </DialogHeader>

          <div className="mt-4 space-y-4 text-xs text-[#B6ABA0] leading-relaxed">
            <p>
              Podés instalar <strong className="text-[#F4EFE6]">Biblioteca</strong> en
              la pantalla de inicio de tu teléfono para abrirla a pantalla completa como
              una app nativa, sin tiendas ni descargas pesadas.
            </p>

            <div className="rounded-2xl bg-[#100D0A] border border-white/10 p-4 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#E5A962] font-semibold">
                Android (Chrome / Edge)
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Tocá el menú superior derecho <strong className="text-[#F4EFE6]">(⋮)</strong> del navegador.</li>
                <li>Elegí <strong className="text-[#F4EFE6]">«Instalar aplicación»</strong> o <strong className="text-[#F4EFE6]">«Agregar a la pantalla principal»</strong>.</li>
                <li>Confirmá tocando <strong className="text-[#F4EFE6]">Instalar</strong>.</li>
              </ol>
            </div>

            <div className="rounded-2xl bg-[#100D0A] border border-white/10 p-4 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#E5A962] font-semibold">
                iPhone / iPad (Safari)
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Tocá el ícono de <strong className="text-[#F4EFE6]">Compartir (↑)</strong> en la barra inferior de Safari.</li>
                <li>Deslizá y tocá <strong className="text-[#F4EFE6]">«Agregar a inicio»</strong>.</li>
                <li>Tocá <strong className="text-[#F4EFE6]">Agregar</strong> arriba a la derecha.</li>
              </ol>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="px-5 py-2 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall() {
  return useContext(PwaInstallContext);
}

export function InstallAppButton({
  className = '',
  label = 'App Celular',
}: {
  className?: string;
  label?: string;
}) {
  const { isInstalled, triggerInstall } = usePwaInstall();
  if (isInstalled) return null;

  return (
    <button
      type="button"
      onClick={triggerInstall}
      title="Descargar e instalar Biblioteca en tu celular"
      className={
        className ||
        'px-3 py-1 rounded-full text-[11px] text-[#E5A962] hover:bg-white/[0.08] transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap'
      }
    >
      <Smartphone className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}
