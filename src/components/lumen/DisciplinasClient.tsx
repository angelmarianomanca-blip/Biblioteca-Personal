'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { DisciplinaDTO } from '@/services/disciplinas.service';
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

interface DisciplinasClientProps {
  initialDisciplinas: DisciplinaDTO[];
  isAdmin: boolean;
}

export function DisciplinasClient({
  initialDisciplinas,
  isAdmin,
}: DisciplinasClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [items, setItems] = useState<DisciplinaDTO[]>(initialDisciplinas);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const [renameTarget, setRenameTarget] = useState<DisciplinaDTO | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<DisciplinaDTO | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const clean = newName.trim();
    if (clean.length < 2) {
      showToast('Ingresá al menos 2 caracteres para la disciplina.', 'warn');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/disciplinas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error?.message || 'No se pudo crear la disciplina.', 'warn');
        return;
      }
      setItems((prev) => [...prev, json.disciplina]);
      setNewName('');
      showToast(`Disciplina «${json.disciplina.nombre}» creada.`, 'accent');
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (!renameTarget) return;
    setSavingRename(true);
    try {
      const res = await fetch(`/api/disciplinas/${renameTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: renameVal.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error?.message || 'No se pudo renombrar.', 'warn');
        return;
      }
      setItems((prev) =>
        prev.map((d) => (d.id === renameTarget.id ? json.disciplina : d))
      );
      setRenameTarget(null);
      showToast(`Disciplina renombrada a «${json.disciplina.nombre}».`, 'accent');
      router.refresh();
    } finally {
      setSavingRename(false);
    }
  }

  async function handleConfirmToggle() {
    if (!toggleTarget) return;
    const nextState = !toggleTarget.activa;
    const res = await fetch(`/api/disciplinas/${toggleTarget.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activa: nextState }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(
        json.error?.message || 'No se pudo actualizar el estado de la disciplina.',
        'warn'
      );
    } else {
      setItems((prev) =>
        prev.map((d) => (d.id === toggleTarget.id ? json.disciplina : d))
      );
      showToast(
        `Disciplina «${json.disciplina.nombre}» ${
          nextState ? 'activada' : 'ocultada'
        }.`
      );
      router.refresh();
    }
    setToggleTarget(null);
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
          TAXONOMÍA EDITORIAL
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium mt-1">
          Disciplinas del Acervo
        </h1>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#16120E] border border-white/10 p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nueva disciplina (ej. Estética Sonora)"
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
          />
          <button
            type="submit"
            disabled={creating}
            className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition"
          >
            {creating ? 'Creando...' : '+ Añadir disciplina'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((d) => (
          <div
            key={d.id}
            className="rounded-2xl bg-[#16120E] border border-white/[0.08] p-5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <h3 className="font-editorial text-2xl text-[#F4EFE6] truncate">
                {d.nombre}
              </h3>
              <p className="text-xs text-[#857B70] mt-0.5">
                {d.cantidadLibros}{' '}
                {d.cantidadLibros === 1 ? 'volumen' : 'volúmenes'} ·{' '}
                {d.activa ? 'Activa' : 'Oculta'}
              </p>
            </div>

            {isAdmin ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setRenameTarget(d);
                    setRenameVal(d.nombre);
                  }}
                  className="px-3 py-1.5 rounded-full text-xs border border-white/10 text-[#B6ABA0] hover:text-white transition cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setToggleTarget(d)}
                  className={`px-3.5 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                    d.activa
                      ? 'border-white/15 text-[#B6ABA0] hover:text-white'
                      : 'border-[#D86928] text-[#D86928] bg-[#D86928]/10'
                  }`}
                >
                  {d.activa ? 'Ocultar' : 'Activar'}
                </button>
              </div>
            ) : (
              <Link
                href={`/biblioteca/catalogo?disciplina=${d.slug}`}
                className="text-xs text-[#D86928] font-semibold shrink-0 hover:underline"
              >
                Ver obras →
              </Link>
            )}
          </div>
        ))}
      </div>

      {/* Renombrar disciplina */}
      <Dialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      >
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
              TAXONOMÍA
            </p>
            <DialogTitle>Renombrar Disciplina</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRename} className="mt-4 space-y-4">
            <input
              type="text"
              required
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2 text-xs text-[#B6ABA0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingRename}
                className="px-5 py-2 rounded-full bg-[#D86928] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Guardar
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmación AlertDialog activar/ocultar */}
      <AlertDialog
        open={toggleTarget !== null}
        onOpenChange={(open) => {
          if (!open) setToggleTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleTarget?.activa
                ? `¿Ocultar «${toggleTarget?.nombre}»?`
                : `¿Reactivar «${toggleTarget?.nombre}»?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.activa
                ? 'Ocultar una disciplina la retira de los filtros públicos. Si tiene obras activas asignadas, el sistema protegerá la integridad y requerirá reasignarlas antes.'
                : 'La disciplina volverá a estar disponible en el catálogo público y en la ingesta de PDFs.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmToggle()}>
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
