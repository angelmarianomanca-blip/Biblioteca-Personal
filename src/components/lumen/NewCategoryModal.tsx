'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import type { DisciplinaDTO } from '@/services/disciplinas.service';

interface NewCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (disciplina: DisciplinaDTO) => void;
}

export function NewCategoryModal({
  open,
  onOpenChange,
  onCreated,
}: NewCategoryModalProps) {
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { showToast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = nombre.trim();
    if (clean.length < 2) {
      setErrorMsg('Ingresá al menos 2 caracteres.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/disciplinas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error?.message || 'No se pudo crear la disciplina.');
        return;
      }
      setNombre('');
      onCreated(json.disciplina);
      onOpenChange(false);
      showToast(`Disciplina «${json.disciplina.nombre}» añadida al acervo.`, 'accent');
    } catch {
      setErrorMsg('Error de conexión al crear la disciplina.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6">
        <DialogHeader>
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
            TAXONOMÍA
          </p>
          <DialogTitle>Nueva Disciplina</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Poesía Contemporánea"
              autoFocus
              className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
            />
            {errorMsg && (
              <p className="text-xs text-[#E57838] mt-1.5">{errorMsg}</p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 text-xs text-[#B6ABA0] hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition"
            >
              {loading ? 'Creando...' : 'Crear'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
