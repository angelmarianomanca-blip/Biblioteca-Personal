'use client';

import React from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import type { LibroDTO } from '@/services/libros.service';
import { SKIN_LABELS } from '@/lib/format';

interface TactileBookCardProps {
  book: LibroDTO;
  onEdit?: (book: LibroDTO) => void;
  onDeactivate?: (book: LibroDTO) => void;
  showAdminActions?: boolean;
}

export function TactileBookCard({
  book,
  onEdit,
  onDeactivate,
  showAdminActions = false,
}: TactileBookCardProps) {
  return (
    <article className="tactile-book group rounded-3xl bg-[#16120E] border border-white/[0.08] p-5 hover:border-[#D86928]/40 transition flex flex-col justify-between">
      <Link href={`/lector/${book.id}`} className="block">
        <div
          className={`tactile-book-inner rounded-2xl aspect-[4/5] bg-gradient-to-br ${book.colorLomo} p-6 flex flex-col justify-between border border-white/10 relative overflow-hidden`}
        >
          <div className="absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/55 via-white/[0.07] to-transparent" />
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#B6ABA0] pl-2 gap-2">
            <span>BIBLIOTECA</span>
            <span className="truncate" style={{ color: book.colorAcento }}>
              {book.disciplinaNombre}
            </span>
          </div>

          <div className="my-auto py-4 pl-2">
            <div className="w-9 h-px mb-4" style={{ background: book.colorAcento }} />
            <h3 className="font-editorial text-3xl text-[#F4EFE6] leading-[1.08] font-medium">
              {book.titulo}
            </h3>
            <p className="font-editorial italic text-lg text-[#B6ABA0] mt-3">
              {book.autor}
            </p>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10 text-[10px] text-[#9A8F82] pl-2">
            <span>
              PDF · {book.tamanoMb} MB · {book.paginas} págs.
            </span>
            <span className="text-[#E5A962]">▶ {book.duracionTexto}</span>
          </div>
        </div>
      </Link>

      <div className="mt-4 pt-3 flex items-center justify-between gap-2 text-xs px-1">
        <span className="text-[#9A8F82] truncate">
          Piel {SKIN_LABELS[book.pielPredeterminada] ?? book.pielPredeterminada}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          {showAdminActions && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(book)}
              className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-[11px] text-[#B6ABA0] hover:text-[#F4EFE6] transition cursor-pointer"
            >
              Editar
            </button>
          )}
          {showAdminActions && onDeactivate && (
            <button
              type="button"
              onClick={() => onDeactivate(book)}
              className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-red-500/20 text-[11px] text-[#857B70] hover:text-red-300 transition cursor-pointer"
            >
              Baja
            </button>
          )}
          <a
            href={`/api/libros/${book.id}/pdf?piel=${book.pielPredeterminada}`}
            download
            title="Descargar PDF con diseño editorial e índice"
            className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-[#D86928]/20 text-[11px] text-[#E5A962] hover:text-white transition inline-flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>PDF</span>
          </a>
          <Link
            href={`/lector/${book.id}`}
            className="font-semibold text-[#F4EFE6] group-hover:text-[#D86928] transition"
          >
            Abrir ↗
          </Link>
        </div>
      </div>
    </article>
  );
}
