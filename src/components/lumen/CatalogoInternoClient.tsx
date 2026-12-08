'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { LibroDTO } from '@/services/libros.service';
import type { DisciplinaDTO } from '@/services/disciplinas.service';
import type { PielLiteraria } from '@/db/schema';
import { getScenePath, SKIN_LABELS } from '@/lib/format';
import { TactileBookCard } from './TactileBookCard';
import { useToast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface CatalogoInternoClientProps {
  initialBooks: LibroDTO[];
  total: number;
  page: number;
  pageSize: number;
  disciplinas: DisciplinaDTO[];
  isAdmin: boolean;
  initialQ: string;
  initialDisciplina: string;
  initialOrden: string;
}

export function CatalogoInternoClient({
  initialBooks,
  total,
  page,
  pageSize,
  disciplinas,
  isAdmin,
  initialQ,
  initialDisciplina,
  initialOrden,
}: CatalogoInternoClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'cubiertas' | 'carta'>('cubiertas');
  const [searchInput, setSearchInput] = useState(initialQ);

  // Modal Editar obra (Admin)
  const [editingBook, setEditingBook] = useState<LibroDTO | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editDiscId, setEditDiscId] = useState<number>(1);
  const [editSkin, setEditSkin] = useState<PielLiteraria>('marfil');
  const [savingEdit, setSavingEdit] = useState(false);

  // AlertDialog baja lógica (Admin)
  const [deactivateTarget, setDeactivateTarget] = useState<LibroDTO | null>(null);

  function pushQuery(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === 'Todas' || v === '1') next.delete(k);
      else next.set(k, v);
    });
    const qs = next.toString();
    router.push(qs ? `/biblioteca/catalogo?${qs}` : '/biblioteca/catalogo');
  }

  function openEditModal(book: LibroDTO) {
    setEditingBook(book);
    setEditTitle(book.titulo);
    setEditAuthor(book.autor);
    setEditSubtitle(book.subtitulo);
    setEditDiscId(book.disciplinaId);
    setEditSkin(book.pielPredeterminada);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBook) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/libros/${editingBook.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: editTitle.trim(),
          autor: editAuthor.trim(),
          subtitulo: editSubtitle.trim(),
          disciplinaId: Number(editDiscId),
          pielPredeterminada: editSkin,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error?.message || 'Error al actualizar la obra.', 'error');
        return;
      }
      showToast(`«${json.libro.titulo}» actualizado.`, 'accent');
      setEditingBook(null);
      router.refresh();
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDeactivate() {
    if (!deactivateTarget) return;
    const res = await fetch(`/api/libros/${deactivateTarget.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: false }),
    });
    if (res.ok) {
      showToast(`«${deactivateTarget.titulo}» dado de baja lógica del catálogo.`);
      router.refresh();
    } else {
      const json = await res.json().catch(() => ({}));
      showToast(json.error?.message || 'No se pudo dar de baja la obra.', 'error');
    }
    setDeactivateTarget(null);
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const activeDisciplinas = disciplinas.filter((d) => d.activa);

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
            BIBLIOTECA COMPLETA · {total} VOLÚMENES
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium mt-1">
            Acervo de Ediciones
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="p-1 rounded-full bg-white/[0.04] border border-white/10 flex items-center">
            <button
              type="button"
              onClick={() => setViewMode('cubiertas')}
              className={
                viewMode === 'cubiertas'
                  ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F4EFE6] text-[#100D0A] cursor-pointer'
                  : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-[#B6ABA0] cursor-pointer'
              }
            >
              Cubiertas 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('carta')}
              className={
                viewMode === 'carta'
                  ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F4EFE6] text-[#100D0A] cursor-pointer'
                  : 'px-3.5 py-1.5 rounded-full text-xs font-medium text-[#B6ABA0] cursor-pointer'
              }
            >
              Carta Editorial
            </button>
          </div>
        </div>
      </div>

      {/* Filtros sincronizados con URL searchParams */}
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pushQuery({ q: searchInput.trim() || null, page: null });
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar por título, autor o temática..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#16120E] border border-white/10 text-xs text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
          />
          <select
            value={initialOrden}
            onChange={(e) => pushQuery({ orden: e.target.value, page: null })}
            className="px-4 py-2.5 rounded-full bg-[#16120E] border border-white/10 text-xs text-[#F4EFE6] cursor-pointer"
          >
            <option value="recent">Más recientes</option>
            <option value="reads">Más escuchados</option>
            <option value="title">Título A–Z</option>
            <option value="pages">Mayor extensión</option>
          </select>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => pushQuery({ disciplina: null, page: null })}
            className={`px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer ${
              !initialDisciplina
                ? 'bg-[#D86928] text-white font-semibold'
                : 'bg-white/[0.04] text-[#B6ABA0] border border-white/10 hover:text-white'
            }`}
          >
            Todas
          </button>
          {activeDisciplinas.map((d) => {
            const active =
              initialDisciplina.toLowerCase() === d.slug.toLowerCase() ||
              initialDisciplina.toLowerCase() === d.nombre.toLowerCase();
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => pushQuery({ disciplina: d.slug, page: null })}
                className={`px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer ${
                  active
                    ? 'bg-[#D86928] text-white font-semibold'
                    : 'bg-white/[0.04] text-[#B6ABA0] border border-white/10 hover:text-white'
                }`}
              >
                {d.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Resultados */}
      {initialBooks.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-[#16120E] border border-white/10">
          <p className="font-editorial text-3xl text-[#F4EFE6]">
            Ningún volumen coincide con los filtros actuales
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              router.push('/biblioteca/catalogo');
            }}
            className="mt-4 px-5 py-2 rounded-full bg-[#D86928] text-white text-xs font-semibold cursor-pointer"
          >
            Restablecer filtros
          </button>
        </div>
      ) : viewMode === 'cubiertas' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {initialBooks.map((b) => (
            <TactileBookCard
              key={b.id}
              book={b}
              showAdminActions={isAdmin}
              onEdit={openEditModal}
              onDeactivate={setDeactivateTarget}
            />
          ))}
        </div>
      ) : (
        <div className="border-t border-white/[0.11]">
          {initialBooks.map((b, idx) => (
            <article
              key={b.id}
              className="editorial-row py-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4 max-w-2xl">
                <span className="font-mono-num text-xs text-[#857B70] pt-2">
                  {String((page - 1) * pageSize + idx + 1).padStart(2, '0')}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#857B70] mb-1">
                    <span className="uppercase tracking-[0.18em] text-[#E5A962] text-[10px]">
                      {b.disciplinaNombre}
                    </span>
                    <span>·</span>
                    <span>PDF {b.tamanoMb} MB</span>
                    <span>·</span>
                    <span>Audio {b.duracionTexto}</span>
                  </div>
                  <Link
                    href={`/lector/${b.id}`}
                    className="font-editorial text-3xl text-[#F4EFE6] hover:text-white transition"
                  >
                    {b.titulo}
                  </Link>
                  <p className="text-xs text-[#B6ABA0] mt-1">
                    <span className="font-editorial italic text-base text-[#E5DFD5]">
                      {b.autor}
                    </span>{' '}
                    — {b.subtitulo}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-xs text-[#B6ABA0] cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeactivateTarget(b)}
                      className="px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-red-500/20 text-xs text-[#857B70] hover:text-red-300 cursor-pointer"
                    >
                      Baja
                    </button>
                  </>
                )}
                <a
                  href={`/api/libros/${b.id}/pdf?piel=${b.pielPredeterminada}`}
                  download
                  title="Descargar PDF con diseño editorial e índice"
                  className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-[#D86928]/20 text-xs text-[#E5A962] transition"
                >
                  PDF ↓
                </a>
                <Link
                  href={`/lector/${b.id}`}
                  className="px-4 py-2 rounded-full text-xs font-semibold bg-[#D86928]/15 text-[#E78B52] border border-[#D86928]/35 hover:bg-[#D86928] hover:text-white transition"
                >
                  Leer ↗
                </Link>
                <div className="arko-oval-thumb hidden sm:block w-20 h-14 shrink-0 relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getScenePath(b.escenaIndex)}
                    alt={b.titulo}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => pushQuery({ page: String(page - 1) })}
            className="px-4 py-1.5 rounded-full bg-white/[0.06] disabled:opacity-40 text-xs cursor-pointer"
          >
            ← Anterior
          </button>
          <span className="font-mono-num text-xs text-[#B6ABA0]">
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => pushQuery({ page: String(page + 1) })}
            className="px-4 py-1.5 rounded-full bg-white/[0.06] disabled:opacity-40 text-xs cursor-pointer"
          >
            Siguiente →
          </button>
        </div>
      )}

      {/* Modal Editar Obra (Admin) */}
      <Dialog
        open={editingBook !== null}
        onOpenChange={(open) => {
          if (!open) setEditingBook(null);
        }}
      >
        <DialogContent className="max-w-lg p-6 rounded-3xl">
          <DialogHeader>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
              EDICIÓN DE METADATOS
            </p>
            <DialogTitle>Editar volumen</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">Título</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#B6ABA0] mb-1">Autoría</label>
                <input
                  type="text"
                  required
                  value={editAuthor}
                  onChange={(e) => setEditAuthor(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B6ABA0] mb-1">
                  Disciplina
                </label>
                <select
                  value={editDiscId}
                  onChange={(e) => setEditDiscId(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6]"
                >
                  {disciplinas.map((d) => (
                    <option key={d.id} value={d.id} className="bg-[#16120E]">
                      {d.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">
                Subtítulo
              </label>
              <input
                type="text"
                value={editSubtitle}
                onChange={(e) => setEditSubtitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">
                Piel predeterminada
              </label>
              <select
                value={editSkin}
                onChange={(e) => setEditSkin(e.target.value as PielLiteraria)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6]"
              >
                {(['marfil', 'sepia', 'nocturna', 'bosque'] as PielLiteraria[]).map(
                  (s) => (
                    <option key={s} value={s} className="bg-[#16120E]">
                      {SKIN_LABELS[s]}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="px-4 py-2 text-xs text-[#B6ABA0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-full bg-[#D86928] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingEdit ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Baja Lógica (Regla 6) */}
      <AlertDialog
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Dar de baja esta edición?</AlertDialogTitle>
            <AlertDialogDescription>
              «{deactivateTarget?.titulo}» se ocultará del catálogo activo
              conservando el historial de lectura y las notas de los lectores
              (baja lógica).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmDeactivate()}>
              Confirmar baja lógica
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
