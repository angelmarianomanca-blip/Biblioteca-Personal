'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { SantuarioDTO } from '@/services/santuario.service';
import type { DisciplinaDTO } from '@/services/disciplinas.service';
import { getScenePath } from '@/lib/format';
import { TactileBookCard } from './TactileBookCard';
import { UploadPdfModal } from './UploadPdfModal';

interface SantuarioInicioClientProps {
  santuario: SantuarioDTO;
  disciplinas: DisciplinaDTO[];
}

export function SantuarioInicioClient({
  santuario,
  disciplinas,
}: SantuarioInicioClientProps) {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);

  const { usuario, continuarLectura, recientes, resumen } = santuario;
  const firstName = usuario.nombre.split(' ')[0];
  const fallbackBook = recientes[0] ?? null;

  return (
    <section className="space-y-9">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
            MI SANTUARIO PERSONAL
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium mt-1">
            Hola, {firstName}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition cursor-pointer w-fit"
        >
          + Subir PDF
        </button>
      </div>

      {/* Tarjeta Continuar Lectura o Bienvenida para cuentas nuevas */}
      {continuarLectura ? (
        <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 rounded-2xl overflow-hidden aspect-[16/10] relative border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getScenePath(continuarLectura.libro.escenaIndex)}
              alt={continuarLectura.libro.titulo}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] uppercase tracking-widest text-[#E5A962]">
              {continuarLectura.libro.disciplinaNombre}
            </span>
          </div>

          <div className="md:col-span-7 space-y-3.5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
              Lectura en curso · {continuarLectura.porcentaje}%
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6] leading-tight">
              {continuarLectura.libro.titulo}
            </h2>
            <p className="text-xs text-[#B6ABA0]">
              {continuarLectura.libro.autor} · PDF {continuarLectura.libro.tamanoMb}{' '}
              MB · Audio {continuarLectura.libro.duracionTexto}
            </p>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D86928] to-[#E5A962]"
                style={{ width: `${continuarLectura.porcentaje}%` }}
              />
            </div>
            <div className="pt-1 flex flex-wrap gap-2.5">
              <Link
                href={`/lector/${continuarLectura.libroId}`}
                className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition"
              >
                Retomar en renglón {continuarLectura.renglonIndex + 1} ↗
              </Link>
              <Link
                href={`/lector/${continuarLectura.libroId}?play=1`}
                className="px-4 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#F4EFE6] text-xs font-medium transition"
              >
                ▶ Reanudar con voz
              </Link>
            </div>
          </div>
        </div>
      ) : fallbackBook ? (
        <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
              COMENZÁ TU LECTURA
            </p>
            <h2 className="font-editorial text-3xl text-[#F4EFE6] mt-1">
              {fallbackBook.titulo}
            </h2>
            <p className="text-xs text-[#B6ABA0] mt-1">
              {fallbackBook.autor} · {fallbackBook.disciplinaNombre}
            </p>
          </div>
          <Link
            href={`/lector/${fallbackBook.id}`}
            className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition w-fit"
          >
            Abrir primera obra ↗
          </Link>
        </div>
      ) : (
        <div className="rounded-3xl bg-[#16120E] border border-dashed border-[#E5A962]/35 p-8 text-center space-y-3">
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
            TU BIBLIOTECA ESTÁ LISTA
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4EFE6]">
            Subí tu primer libro en PDF
          </h2>
          <p className="text-xs text-[#B6ABA0] max-w-md mx-auto leading-relaxed">
            Se maquetará automáticamente con la Plantilla Editorial, índice lateral
            de títulos y subtítulos, 4 pieles de lectura y audiolibro con foco óptico.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="px-6 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition cursor-pointer"
            >
              + Cargar mi primer PDF
            </button>
          </div>
        </div>
      )}

      {/* Métricas personales de tu biblioteca */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#16120E] border border-white/[0.08]">
            <p className="text-[11px] uppercase tracking-wider text-[#857B70]">
              Mis Volúmenes
            </p>
            <p className="font-editorial text-4xl text-[#F4EFE6] mt-1">
              {resumen.volumenes}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#16120E] border border-white/[0.08]">
            <p className="text-[11px] uppercase tracking-wider text-[#857B70]">
              Mis Disciplinas
            </p>
            <p className="font-editorial text-4xl text-[#F4EFE6] mt-1">
              {resumen.disciplinasActivas}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#16120E] border border-white/[0.08]">
            <p className="text-[11px] uppercase tracking-wider text-[#857B70]">
              Mi Acervo PDF
            </p>
            <p className="font-editorial text-4xl text-[#E5A962] mt-1">
              {resumen.almacenamientoGb.toFixed(2)} GB
            </p>
            <p className="text-[10px] text-[#857B70] mt-1">
              Cuota: {resumen.cuotaGb} GB ({resumen.porcentajeCuota}%)
            </p>
          </div>
        </div>

        {resumen.alertaCuota && (
          <div className="rounded-2xl border border-[#E5A962]/45 bg-[#E5A962]/10 px-4 py-3 text-xs text-[#F4EFE6]">
            Tu almacenamiento PDF alcanzó el <strong>{resumen.porcentajeCuota}%</strong>{' '}
            de la cuota configurada ({resumen.cuotaGb} GB).
          </div>
        )}
      </div>

      {/* Ediciones Recientes */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-editorial text-3xl text-[#F4EFE6]">
            Ediciones Recientes
          </h2>
          <Link
            href="/biblioteca/catalogo"
            className="text-xs text-[#E5A962] hover:underline"
          >
            Ver todas →
          </Link>
        </div>

        {recientes.length === 0 ? (
          <div className="rounded-3xl bg-[#16120E] border border-white/10 p-10 text-center text-xs text-[#857B70]">
            Aún no subiste libros a tu biblioteca personal.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recientes.map((b) => (
              <TactileBookCard key={b.id} book={b} />
            ))}
          </div>
        )}
      </div>

      <UploadPdfModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        disciplinas={disciplinas}
        onPublished={() => router.refresh()}
      />
    </section>
  );
}
