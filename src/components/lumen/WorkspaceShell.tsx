'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AuthUser } from '@/lib/auth';
import type { DisciplinaDTO } from '@/services/disciplinas.service';
import { UploadPdfModal } from './UploadPdfModal';
import { InstallAppButton } from './PwaInstallProvider';
import { useToast } from '@/components/ui/toast';

interface WorkspaceShellProps {
  user: AuthUser;
  disciplinas: DisciplinaDTO[];
  children: React.ReactNode;
}

export function WorkspaceShell({
  user,
  disciplinas,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = user.rol === 'admin';

  const navItems = [
    { href: '/biblioteca', label: 'Mi Santuario', exact: true },
    { href: '/biblioteca/catalogo', label: 'Acervo Completo', exact: false },
    { href: '/biblioteca/disciplinas', label: 'Disciplinas', exact: false },
    ...(isAdmin
      ? [{ href: '/biblioteca/usuarios', label: 'Usuarios y Roles', exact: false }]
      : []),
    { href: '/perfil', label: 'Mi Perfil', exact: true },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      showToast('Sesión cerrada correctamente.');
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#100D0A] text-[#F4EFE6] flex flex-col lg:flex-row">
      {/* Sidebar fijo en escritorio */}
      <aside className="hidden lg:flex lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#15110D] border-r border-white/[0.08] p-6 flex-col justify-between z-30">
        <div>
          <Link href="/" className="flex items-center gap-2.5 mb-8 group">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D86928]" />
            <span className="text-sm font-semibold tracking-[0.24em] uppercase">Biblioteca</span>
          </Link>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`w-full px-4 py-2.5 rounded-xl text-left text-xs font-medium transition flex items-center justify-between ${
                    active
                      ? 'bg-[#D86928] text-white font-semibold shadow-lg shadow-[#D86928]/20'
                      : 'text-[#B6ABA0] hover:bg-white/[0.06] hover:text-[#F4EFE6]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span>•</span>}
                </Link>
              );
            })}
          </nav>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="mt-4 w-full px-4 py-2.5 rounded-xl border border-dashed border-[#E5A962]/45 text-[#E5A962] hover:bg-[#E5A962]/10 text-xs font-semibold text-left transition cursor-pointer"
            >
              + Subir PDF Pesado
            </button>
          )}
        </div>

        <div className="space-y-3 pt-5 border-t border-white/[0.08]">
          <div className="p-3.5 rounded-2xl bg-[#1C1712] border border-white/[0.07]">
            <p className="text-xs font-semibold text-[#F4EFE6] truncate">
              {user.nombre}
            </p>
            <p className="text-[11px] text-[#857B70] truncate">{user.email}</p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#D86928]/20 text-[#E78B52]">
                {isAdmin ? 'Administrador' : 'Lector'}
              </span>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="text-[10px] text-[#E5A962] hover:underline cursor-pointer"
              >
                Salir
              </button>
            </div>
          </div>

          <InstallAppButton
            label="Descargar en celular"
            className="w-full px-3 py-2 rounded-xl text-xs text-[#E5A962] hover:bg-[#E5A962]/10 text-left transition flex items-center gap-2 cursor-pointer"
          />

          <Link
            href="/"
            className="block w-full px-3 py-2 rounded-xl text-xs text-[#B6ABA0] hover:bg-white/[0.05] hover:text-white text-left transition"
          >
            ← Volver al Recorrido 3D
          </Link>
        </div>
      </aside>

      {/* Cabecera sticky móvil (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#15110D]/95 backdrop-blur-md border-b border-white/10 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="text-xs font-semibold tracking-[0.25em] text-[#F4EFE6]"
          >
            ← BIBLIOTECA
          </Link>
          <div className="flex items-center gap-2">
            <InstallAppButton
              label="App"
              className="px-2.5 py-1 rounded-full bg-[#E5A962]/15 text-[#E5A962] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
            />
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] text-[#F4EFE6]">
              {isAdmin ? 'Admin' : 'Lector'}
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="px-3 py-1 rounded-full bg-[#D86928] text-white text-[11px] font-semibold cursor-pointer"
              >
                + PDF
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-2.5 py-1 rounded-full bg-white/[0.06] text-[11px] text-[#B6ABA0] cursor-pointer"
            >
              Salir
            </button>
          </div>
        </div>
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap ${
                  active
                    ? 'bg-[#D86928] text-white font-semibold'
                    : 'bg-white/[0.05] text-[#B6ABA0]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 lg:ml-64 p-5 sm:p-8 lg:p-12 max-w-6xl w-full mx-auto">
        {children}
      </main>

      {isAdmin && (
        <UploadPdfModal
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          disciplinas={disciplinas}
          onPublished={() => router.refresh()}
        />
      )}
    </div>
  );
}
