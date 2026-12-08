export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'recurso';
}

export function normalizeText(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

export function formatDurationFromLines(lineCount: number, pages?: number): string {
  const totalMinutes = pages
    ? Math.max(15, Math.round(pages * 1.1))
    : Math.max(5, Math.round(lineCount * 0.45));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return 'Sin registro';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Reciente';
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Hace un momento';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Hace ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return 'Ayer';
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

export function nowIso(): string {
  return new Date().toISOString();
}

export const SCENE_PATHS = [
  '/scenes/scene-01.jpg',
  '/scenes/scene-02.jpg',
  '/scenes/scene-03.jpg',
  '/scenes/scene-04.jpg',
  '/scenes/scene-05.jpg',
] as const;

export function getScenePath(index: number): string {
  const safe = Math.abs(Math.floor(index || 0)) % SCENE_PATHS.length;
  return SCENE_PATHS[safe];
}

export const SKIN_LABELS = {
  marfil: 'Marfil Clásico',
  sepia: 'Sepia Pergamino',
  nocturna: 'Tinta Nocturna',
  bosque: 'Bosque Botánico',
} as const;
