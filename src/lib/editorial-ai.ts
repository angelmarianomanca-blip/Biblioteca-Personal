import type { TipoBloque } from '@/db/schema';
import { TIPOS_BLOQUE } from './estructura';

export interface RawEditorialBlock {
  tipo: TipoBloque;
  etiqueta: string | null;
  texto: string;
}

const VALID_TIPOS = new Set<string>(TIPOS_BLOQUE);

export function isAiLayoutConfigured(): {
  enabled: boolean;
  provider: 'gemini' | 'openai' | null;
} {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10) {
    return { enabled: true, provider: 'gemini' };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10) {
    return { enabled: true, provider: 'openai' };
  }
  return { enabled: false, provider: null };
}

/**
 * Clasificador heurístico editorial de alta precisión (funciona 100% offline sin API key
 * y sirve además como pre-etiquetado para la pasada de IA).
 */
export function classifyBlockHeuristic(rawBlock: string): RawEditorialBlock {
  const text = rawBlock.replace(/\s+/g, ' ').trim();
  if (!text) return { tipo: 'parrafo', etiqueta: null, texto: '' };

  // 1. Prácticas / Ejercicios / Actividades / Aplicación / Desafíos
  const practicaMatch = text.match(
    /^(pr[áa]ctica(?:\s+diaria|\s+\d+)?|ejercicio(?:\s+\d+)?|actividad(?:\s+\d+)?|desaf[ií]o(?:\s+del\s+d[ií]a|\s+\d+)?|aplicaci[oó]n(?:\s+pr[áa]ctica)?|para\s+practicar|tarea(?:\s+\d+)?|taller|pasos?\s+pr[áa]cticos?|manos\s+a\s+la\s+obra)\s*[:.\-—–]\s*(.+)$/i
  );
  if (practicaMatch) {
    return {
      tipo: 'practica',
      etiqueta: practicaMatch[1].trim(),
      texto: practicaMatch[2].trim(),
    };
  }

  // 2. Ejemplos / Casos prácticos
  const ejemploMatch = text.match(
    /^(ejemplo(?:\s+\d+)?|caso\s+pr[áa]ctico(?:\s+\d+)?|caso\s+de\s+estudio(?:\s+\d+)?|ilustraci[oó]n(?:\s+\d+)?|por\s+ejemplo)\s*[:.\-—–]\s*(.+)$/i
  );
  if (ejemploMatch) {
    return {
      tipo: 'ejemplo',
      etiqueta: ejemploMatch[1].trim(),
      texto: ejemploMatch[2].trim(),
    };
  }

  // 3. Comentarios / Reflexiones / Análisis / Meditación
  const comentarioMatch = text.match(
    /^(comentario(?:\s+\d+)?|reflexi[oó]n(?:\s+del\s+d[ií]a|\s+\d+)?|an[áa]lisis|observaci[oó]n\s+editorial|meditaci[oó]n|pensamiento(?:\s+clave)?|para\s+reflexionar)\s*[:.\-—–]\s*(.+)$/i
  );
  if (comentarioMatch) {
    return {
      tipo: 'comentario',
      etiqueta: comentarioMatch[1].trim(),
      texto: comentarioMatch[2].trim(),
    };
  }

  // 4. Oración / Plegaria (común en devocionales y textos espirituales)
  const oracionMatch = text.match(
    /^(oraci[oó]n(?:\s+del\s+d[ií]a|\s+final|\s+inicial)?|plegaria)\s*[:.\-—–]\s*(.+)$/i
  );
  if (oracionMatch) {
    return {
      tipo: 'oracion',
      etiqueta: oracionMatch[1].trim(),
      texto: oracionMatch[2].trim(),
    };
  }

  // 5. Notas / Tips / Advertencias / Importante / Recordatorio
  const notaMatch = text.match(
    /^(nota(?:\s+al\s+pie|\s+editorial|\s+importante|\s+\d+)?|importante|atenci[oó]n|advertencia|recuerda|recordatorio|consejo|tip|dato\s+clave|observaci[oó]n)\s*[:.\-—–]\s*(.+)$/i
  );
  if (notaMatch) {
    return {
      tipo: 'nota',
      etiqueta: notaMatch[1].trim(),
      texto: notaMatch[2].trim(),
    };
  }

  // 6. Definiciones / Concepto / Glosario
  const defMatch = text.match(
    /^(definici[oó]n|concepto(?:\s+clave)?|glosario|significado|t[ée]rmino)\s*[:.\-—–]\s*(.+)$/i
  );
  if (defMatch) {
    return {
      tipo: 'definicion',
      etiqueta: defMatch[1].trim(),
      texto: defMatch[2].trim(),
    };
  }

  // 7. Citas / Versículos / Epígrafes
  const citaPrefixMatch = text.match(
    /^(cita|vers[ií]culo(?:\s+clave|\s+del\s+d[ií]a)?|lectura\s+b[ií]blica|ep[ií]grafe|frase\s+clave)\s*[:.\-—–]\s*(.+)$/i
  );
  if (citaPrefixMatch) {
    return {
      tipo: 'cita',
      etiqueta: citaPrefixMatch[1].trim(),
      texto: citaPrefixMatch[2].trim(),
    };
  }
  if (
    (/^[«"“]/.test(text) && /[»"”](\s*\([^)]{2,50}\)|\s*[—–-]\s*.{2,50})?\.?$/.test(text)) ||
    /^[«"“].+[»"”]$/.test(text)
  ) {
    return { tipo: 'cita', etiqueta: 'Cita', texto: text };
  }

  // 8. Listas (viñetas o numeración corta)
  if (/^([•●▪▸‣\-–—*]\s+|\d{1,2}[).]\s+|[a-zA-Z][).]\s+)/.test(text)) {
    const cleanItem = text.replace(/^[•●▪▸‣\-–—*]\s+/, '').trim();
    return { tipo: 'lista', etiqueta: null, texto: cleanItem };
  }

  // 9. Subtítulos (líneas breves sin punto final, numeración 1.1 / 2.3 o encabezados en mayúscula/Title Case)
  const isSubNum = /^\d{1,2}\.\d{1,2}(\.\d{1,2})?\s+.{2,95}$/.test(text);
  const isShortHeading =
    text.length >= 4 &&
    text.length <= 92 &&
    !/[.;!?]$/.test(text) &&
    !/^(el|la|los|las|un|una|en|de|por|para|con|sin|pero|porque|aunque|cuando|si)\s/i.test(
      text
    ) &&
    text.split(/\s+/).length <= 13 &&
    (text === text.toUpperCase() || /^[A-ZÁÉÍÓÚÑ¿¡0-9]/.test(text));

  if (isSubNum || isShortHeading) {
    // Evitar confundir una oración corta normal con subtítulo si contiene coma y verbo común
    if (isSubNum || (!text.includes(',') && text.split(/\s+/).length <= 10)) {
      return { tipo: 'subtitulo', etiqueta: null, texto: text };
    }
  }

  return { tipo: 'parrafo', etiqueta: null, texto: text };
}

interface AiClassificationItem {
  i: number;
  tipo: string;
  etiqueta?: string | null;
}

const SYSTEM_PROMPT = `Sos un editor literario y maquetador de libros experto.
Tu tarea es clasificar cada bloque de texto extraído de un PDF en su rol editorial exacto para una plantilla de lectura limpia y bien separada.

Tipos válidos (usá SOLO uno de estos valores exactos):
- "titulo": título principal de capítulo, día, parte o unidad (se incluirá como nivel 1 del índice).
- "subtitulo": subtítulo o encabezado de subsección dentro del capítulo (se incluirá como nivel 2 del índice para anclar).
- "parrafo": texto narrativo o expositivo normal.
- "cita": cita textual, versículo, epígrafe o frase destacada.
- "ejemplo": ejemplo ilustrativo, caso práctico o caso de estudio.
- "practica": ejercicio, práctica, actividad, desafío, pregunta de aplicación o tarea para el lector.
- "comentario": comentario editorial, reflexión, análisis o meditación sobre el tema.
- "nota": nota aclaratoria, advertencia, consejo, tip o recuadro importante.
- "definicion": definición formal, glosario o concepto clave.
- "lista": ítem de lista numerada o con viñetas.
- "oracion": oración o plegaria (si el texto es devocional/espiritual).

Reglas:
1. Respondé EXCLUSIVAMENTE un JSON válido con el formato: {"items":[{"i":0,"tipo":"...","etiqueta":null}]}
2. "etiqueta" es opcional y breve (ej: "Ejemplo 1", "Práctica", "Reflexión", "Versículo", "Nota clave"), solo cuando aporta claridad visual; si no hace falta, null.
3. Conservá TODOS los índices "i" recibidos, sin omitir ni reordenar ninguno.`;

async function callGeminiRefiner(
  payload: Array<{ i: number; pre: TipoBloque; text: string }>
): Promise<AiClassificationItem[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Clasificá estos bloques del PDF:\n${JSON.stringify(payload)}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) return null;
  const parsed = JSON.parse(raw) as { items?: AiClassificationItem[] };
  return Array.isArray(parsed.items) ? parsed.items : null;
}

async function callOpenAiRefiner(
  payload: Array<{ i: number; pre: TipoBloque; text: string }>
): Promise<AiClassificationItem[] | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Clasificá estos bloques del PDF:\n${JSON.stringify(payload)}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) return null;
  const parsed = JSON.parse(raw) as { items?: AiClassificationItem[] };
  return Array.isArray(parsed.items) ? parsed.items : null;
}

/**
 * Refina un lote de bloques ya pre-clasificados heurísticamente usando IA
 * (Gemini u OpenAI si hay clave en entorno). Si no hay clave o la API falla,
 * devuelve intacta la clasificación heurística sin interrumpir la carga del PDF.
 */
export async function refineBlocksWithAi(
  blocks: RawEditorialBlock[],
  usarIA = true
): Promise<{ blocks: RawEditorialBlock[]; aiApplied: boolean; provider: string | null }> {
  if (!usarIA || blocks.length === 0) {
    return { blocks, aiApplied: false, provider: null };
  }

  const ai = isAiLayoutConfigured();
  if (!ai.enabled || !ai.provider) {
    return { blocks, aiApplied: false, provider: null };
  }

  const result = blocks.map((b) => ({ ...b }));
  const BATCH_SIZE = 40;
  let appliedAny = false;

  for (let offset = 0; offset < result.length; offset += BATCH_SIZE) {
    const slice = result.slice(offset, offset + BATCH_SIZE);
    const payload = slice.map((b, localIdx) => ({
      i: offset + localIdx,
      pre: b.tipo,
      text: b.texto.slice(0, 320),
    }));

    try {
      const items =
        ai.provider === 'gemini'
          ? await callGeminiRefiner(payload)
          : await callOpenAiRefiner(payload);

      if (items) {
        for (const it of items) {
          if (
            typeof it.i === 'number' &&
            it.i >= offset &&
            it.i < offset + slice.length &&
            VALID_TIPOS.has(it.tipo)
          ) {
            result[it.i].tipo = it.tipo as TipoBloque;
            if (typeof it.etiqueta === 'string' && it.etiqueta.trim().length > 0) {
              result[it.i].etiqueta = it.etiqueta.trim().slice(0, 48);
            } else if (it.etiqueta === null) {
              result[it.i].etiqueta = result[it.i].etiqueta;
            }
          }
        }
        appliedAny = true;
      }
    } catch {
      // Fallo de red o cuota: se conserva la heurística sin abortar la carga
    }
  }

  return {
    blocks: result,
    aiApplied: appliedAny,
    provider: appliedAny ? ai.provider : null,
  };
}
