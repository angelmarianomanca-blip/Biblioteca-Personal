'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import type { DisciplinaDTO } from '@/services/disciplinas.service';
import type { LibroDTO } from '@/services/libros.service';
import type { PielLiteraria } from '@/db/schema';

interface UploadPdfModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disciplinas: DisciplinaDTO[];
  onPublished?: (book: LibroDTO) => void;
}

const TOTAL_CHUNKS = 20;
const MAX_RETRIES = 3;

const SKIN_OPTIONS: Array<{ id: PielLiteraria; name: string; desc: string }> = [
  { id: 'marfil', name: 'Marfil Clásico', desc: 'Algodón cálido · Terracota' },
  { id: 'sepia', name: 'Sepia Pergamino', desc: 'Tono archivo · Ámbar' },
  { id: 'nocturna', name: 'Tinta Nocturna', desc: 'Expreso · Cobre' },
  { id: 'bosque', name: 'Bosque Botánico', desc: 'Verde musgo · Oro viejo' },
];

/**
 * Ingesta real en 20 bloques con reintento automático (hasta 3 intentos por bloque),
 * Plantilla Editorial Inteligente (+ IA opcional) y previsualización en vivo.
 */
export function UploadPdfModal({
  open,
  onOpenChange,
  disciplinas,
  onPublished,
}: UploadPdfModalProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeDisciplinas = disciplinas.filter((d) => d.activa);
  const [uploadToken, setUploadToken] = useState<string | null>(null);
  const [fileLabel, setFileLabel] = useState(
    'Arrastrá tu archivo PDF aquí o seleccionalo desde tu dispositivo'
  );
  const [chunksDone, setChunksDone] = useState<boolean[]>(() =>
    Array(TOTAL_CHUNKS).fill(false)
  );
  const [chunksError, setChunksError] = useState<boolean[]>(() =>
    Array(TOTAL_CHUNKS).fill(false)
  );
  const [showChunkPanel, setShowChunkPanel] = useState(false);
  const [chunkStatus, setChunkStatus] = useState('Iniciando transmisión...');
  const [chunkPct, setChunkPct] = useState(0);
  const [chunksReady, setChunksReady] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [subtitulo, setSubtitulo] = useState('');
  const [disciplinaId, setDisciplinaId] = useState<number>(
    activeDisciplinas[0]?.id ?? 0
  );
  const [piel, setPiel] = useState<PielLiteraria>('marfil');
  const [usarIA, setUsarIA] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUploadToken(null);
      setFileLabel(
        'Arrastrá tu archivo PDF aquí o seleccionalo desde tu dispositivo'
      );
      setChunksDone(Array(TOTAL_CHUNKS).fill(false));
      setChunksError(Array(TOTAL_CHUNKS).fill(false));
      setShowChunkPanel(false);
      setChunkStatus('Iniciando transmisión...');
      setChunkPct(0);
      setChunksReady(false);
      setIsUploading(false);
      setIsPublishing(false);
      setTitulo('');
      setAutor('');
      setSubtitulo('');
      setPiel('marfil');
      setErrorMsg(null);
      if (activeDisciplinas[0]) {
        setDisciplinaId(activeDisciplinas[0].id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function uploadSingleChunkWithRetry(
    token: string,
    index: number,
    blob: Blob
  ): Promise<boolean> {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await fetch(`/api/ingesta/${token}/bloques/${index}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: blob,
        });
        if (res.ok) return true;
      } catch {
        // reintentar
      }
      await new Promise((r) => setTimeout(r, 250 * attempt));
    }
    return false;
  }

  async function handleRealFile(file: File) {
    setErrorMsg(null);

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Solo se admiten archivos con extensión .pdf.');
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setErrorMsg('El archivo supera el límite máximo de 500 MB.');
      return;
    }

    const sizeMb = Math.max(0.1, Number((file.size / (1024 * 1024)).toFixed(1)));
    const cleanName = file.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');
    setTitulo((prev) => prev || cleanName);
    setFileLabel(`${file.name} · ${sizeMb} MB`);
    setShowChunkPanel(true);
    setChunksDone(Array(TOTAL_CHUNKS).fill(false));
    setChunksError(Array(TOTAL_CHUNKS).fill(false));
    setChunkPct(0);
    setChunksReady(false);
    setIsUploading(true);
    setChunkStatus('Abriendo sesión de carga fraccionada en servidor...');

    try {
      const totalBloques = Math.min(TOTAL_CHUNKS, Math.max(1, file.size));
      const initRes = await fetch('/api/ingesta/iniciar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombreArchivo: file.name,
          tamanoBytes: file.size,
          totalBloques,
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) {
        setErrorMsg(initJson.error?.message || 'Error al iniciar la ingesta.');
        setIsUploading(false);
        return;
      }

      const token: string = initJson.token;
      setUploadToken(token);

      const chunkSize = Math.ceil(file.size / totalBloques);
      let completed = 0;

      const CONCURRENCY = 4;
      let cursor = 0;
      let anyFailed = false;

      const worker = async () => {
        while (cursor < totalBloques) {
          const idx = cursor++;
          const start = idx * chunkSize;
          const end = Math.min(file.size, start + chunkSize);
          const slice = file.slice(start, end);

          setChunkStatus(
            `Transmitiendo bloque ${Math.min(completed + 1, totalBloques)}/${totalBloques} (${sizeMb} MB)...`
          );

          const ok = await uploadSingleChunkWithRetry(token, idx, slice);
          if (!ok) {
            anyFailed = true;
            setChunksError((prev) => {
              const next = [...prev];
              next[idx] = true;
              return next;
            });
            return;
          }

          completed++;
          setChunksDone((prev) => {
            const next = [...prev];
            next[idx] = true;
            return next;
          });
          setChunkPct(Math.round((completed / totalBloques) * 100));
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, totalBloques) }, () => worker())
      );

      if (anyFailed) {
        setErrorMsg(
          'Uno o más bloques fallaron tras 3 reintentos automáticos. Intentá nuevamente.'
        );
        setChunkStatus('Error en transmisión de bloques.');
        setIsUploading(false);
        return;
      }

      setChunksReady(true);
      setIsUploading(false);
      setChunkStatus(
        `✓ ${sizeMb} MB recibidos (${totalBloques}/${totalBloques} bloques) · Listo para maquetar y publicar`
      );
    } catch {
      setErrorMsg('Error de red durante la transmisión por bloques.');
      setIsUploading(false);
    }
  }

  async function handlePublish() {
    setErrorMsg(null);
    if (!uploadToken || !chunksReady) {
      setErrorMsg('Seleccioná un archivo PDF y aguardá a que se completen los bloques.');
      return;
    }
    if (!titulo.trim()) {
      setErrorMsg('Escribí un título para la edición.');
      return;
    }
    if (!autor.trim()) {
      setErrorMsg('Indicá la autoría de la edición.');
      return;
    }
    if (!disciplinaId) {
      setErrorMsg('Creá o seleccioná una disciplina primero.');
      return;
    }
    if (isUploading) {
      setErrorMsg('Esperá a que finalice la transmisión de los 20 bloques.');
      return;
    }

    setIsPublishing(true);
    try {
      setChunkStatus(
        usarIA
          ? 'Aplicando Plantilla Editorial + IA (títulos, subtítulos, ejemplos, prácticas)...'
          : 'Aplicando Plantilla Editorial y generando índice de capítulos...'
      );
      const res = await fetch(`/api/ingesta/${uploadToken}/finalizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          autor: autor.trim(),
          subtitulo: subtitulo.trim(),
          disciplinaId: Number(disciplinaId),
          pielPredeterminada: piel,
          usarIA,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json.error?.message || 'No se pudo publicar la obra editorial.'
        );
        setIsPublishing(false);
        return;
      }

      const created: LibroDTO = json.libro;
      showToast(`«${created.titulo}» publicado y maquetado con éxito.`, 'accent');
      onPublished?.(created);
      onOpenChange(false);
      router.push(`/lector/${created.id}`);
    } catch {
      setErrorMsg('Error de conexión al publicar la obra.');
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0">
        <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-white/10 pr-16">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
              MÓDULO DE INGESTA FRACCIONADA
            </p>
            <DialogTitle className="font-editorial text-3xl text-[#F4EFE6]">
              Cargar PDF y Maquetar
            </DialogTitle>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Izquierda: Dropzone por bloques + metadatos */}
          <div className="space-y-5">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void handleRealFile(dropped);
              }}
              className="rounded-2xl border border-dashed border-white/20 bg-[#100D0A] p-5 text-center"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleRealFile(f);
                }}
              />
              <p className="text-sm font-medium text-[#F4EFE6]">{fileLabel}</p>
              <p className="text-xs text-[#857B70] mt-1">
                Transmisión paralela en 20 bloques con reintento automático (hasta 500 MB)
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  disabled={isUploading || isPublishing}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50"
                >
                  Seleccionar PDF local
                </button>
              </div>

              {showChunkPanel && (
                <div className="mt-5 text-left bg-[#16120E] rounded-xl p-3.5 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#E5A962] font-medium truncate">
                      {chunkStatus}
                    </span>
                    <span className="font-mono-num text-[#F4EFE6] shrink-0">
                      {chunkPct}%
                    </span>
                  </div>
                  <div className="grid grid-cols-10 gap-1.5">
                    {chunksDone.map((done, i) => (
                      <div
                        key={i}
                        className={`chunk-cell ${done ? 'is-done' : ''} ${
                          chunksError[i] ? 'is-error' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#B6ABA0] mb-1">
                  Título de la edición
                </label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ej. Poética de la Luz Mediterránea"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#B6ABA0] mb-1">
                    Autoría
                  </label>
                  <input
                    type="text"
                    value={autor}
                    onChange={(e) => setAutor(e.target.value)}
                    placeholder="Ej. Valeria Montalvo"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#B6ABA0] mb-1">
                    Disciplina
                  </label>
                  <select
                    value={disciplinaId}
                    onChange={(e) => setDisciplinaId(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
                  >
                    {activeDisciplinas.map((d) => (
                      <option key={d.id} value={d.id} className="bg-[#16120E]">
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#B6ABA0] mb-1">
                  Subtítulo editorial (opcional)
                </label>
                <input
                  type="text"
                  value={subtitulo}
                  onChange={(e) => setSubtitulo(e.target.value)}
                  placeholder="Breve reseña para la carta del catálogo..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                />
              </div>

              <label className="flex items-start gap-3 rounded-xl bg-[#100D0A] border border-white/10 px-3.5 py-2.5 cursor-pointer hover:border-[#D86928]/45 transition">
                <input
                  type="checkbox"
                  checked={usarIA}
                  onChange={(e) => setUsarIA(e.target.checked)}
                  className="mt-0.5 accent-[#D86928] cursor-pointer"
                />
                <div className="leading-snug">
                  <span className="block text-xs font-semibold text-[#F4EFE6]">
                    Plantilla Editorial Inteligente (+ IA)
                  </span>
                  <span className="block text-[11px] text-[#857B70]">
                    Detecta y separa automáticamente títulos, subtítulos (anclables en el
                    índice), ejemplos, prácticas, comentarios, citas, notas y listas.
                  </span>
                </div>
              </label>

              {errorMsg && (
                <p className="text-xs text-[#E57838] bg-[#D86928]/10 border border-[#D86928]/30 rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>

          {/* Derecha: Selección de piel + previsualización en vivo */}
          <div className="flex flex-col justify-between space-y-5">
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-2">
                Piel Literaria Predeterminada
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SKIN_OPTIONS.map((opt) => {
                  const active = piel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPiel(opt.id)}
                      className={`px-3 py-2.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                        active
                          ? 'bg-[#D86928]/15 border-[#D86928] text-[#F4EFE6]'
                          : 'bg-white/[0.03] border-white/10 text-[#B6ABA0] hover:border-white/25'
                      }`}
                    >
                      <span className="block font-semibold">{opt.name}</span>
                      <span className="text-[10px] opacity-70">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#857B70] block mb-2">
                  Previsualización del pliego resultante
                </span>
                <div
                  className={`skin-${piel} literary-sheet rounded-2xl p-5 shadow-lg`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className="text-[8.5px] uppercase tracking-[0.22em] font-semibold"
                        style={{ color: 'var(--paper-accent)' }}
                      >
                        CAPÍTULO 01 · EDICIÓN EDITORIAL
                      </p>
                      <h4 className="font-editorial text-2xl font-semibold mt-1 leading-tight truncate">
                        {titulo.trim() || 'Título de tu obra'}
                      </h4>
                      <p
                        className="font-editorial italic text-xs mt-0.5"
                        style={{ color: 'var(--paper-muted)' }}
                      >
                        {autor.trim() || 'Autoría'}
                      </p>
                    </div>
                    <span
                      className="font-editorial text-4xl leading-none select-none shrink-0"
                      style={{ color: 'var(--paper-watermark)' }}
                    >
                      01
                    </span>
                  </div>

                  <div className="my-3 flex items-center gap-2">
                    <span
                      className="flex-1 h-px"
                      style={{ backgroundColor: 'var(--paper-gold)', opacity: 0.55 }}
                    />
                    <span className="text-[9px]" style={{ color: 'var(--paper-accent)' }}>
                      ◆
                    </span>
                    <span
                      className="flex-1 h-px"
                      style={{ backgroundColor: 'var(--paper-gold)', opacity: 0.55 }}
                    />
                  </div>

                  <div className="literary-dropcap">
                    <p className="font-editorial text-sm leading-relaxed">
                      El papel digital honra siglos de oficio impresor para que la lectura
                      prolongada sea un descanso y jamás una fatiga ocular.
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div
                      className="rounded-xl border border-t-[3px] px-2.5 py-2"
                      style={{
                        backgroundColor: 'var(--paper-sage-bg)',
                        borderColor: 'var(--paper-sage-border)',
                        borderTopColor: 'var(--paper-sage-accent)',
                      }}
                    >
                      <span
                        className="block text-[8px] uppercase tracking-[0.18em] font-bold mb-0.5"
                        style={{ color: 'var(--paper-sage-accent)' }}
                      >
                        EJEMPLO APLICABLE
                      </span>
                      <span className="font-editorial text-xs opacity-90">
                        Casos reales en tarjeta salvia.
                      </span>
                    </div>
                    <div
                      className="rounded-xl border border-l-[3px] px-2.5 py-2"
                      style={{
                        backgroundColor: 'var(--paper-amber-bg)',
                        borderColor: 'var(--paper-amber-border)',
                        borderLeftColor: 'var(--paper-amber-accent)',
                      }}
                    >
                      <span
                        className="block text-[8px] uppercase tracking-[0.18em] font-bold mb-0.5"
                        style={{ color: 'var(--paper-amber-accent)' }}
                      >
                        PRÁCTICA · DESAFÍO
                      </span>
                      <span className="font-editorial text-xs opacity-90">
                        Aplicación clara en ocre cálido.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="px-4 py-2 text-xs text-[#B6ABA0] hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isUploading || isPublishing || !chunksReady}
                onClick={handlePublish}
                className="px-6 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold transition shadow-lg shadow-[#D86928]/25 cursor-pointer"
              >
                {isPublishing ? 'Publicando...' : 'Publicar y Abrir Edición ↗'}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
