import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#100D0A] text-[#F4EFE6] flex items-center justify-center px-6">
      <div className="max-w-md text-center space-y-5">
        <p className="font-mono-num text-xs tracking-[0.26em] text-[#D86928] uppercase">
          404 · SALA NO ENCONTRADA
        </p>
        <h1 className="font-editorial text-5xl font-medium">
          Este volumen no figura en el estante
        </h1>
        <p className="text-sm text-[#B6ABA0] leading-relaxed">
          Es posible que la obra haya sido dada de baja o que el enlace haya
          cambiado.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-xs font-medium hover:bg-white/[0.12] transition"
          >
            Volver a Portada
          </Link>
          <Link
            href="/biblioteca"
            className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition"
          >
            Ir a Mi Biblioteca
          </Link>
        </div>
      </div>
    </main>
  );
}
