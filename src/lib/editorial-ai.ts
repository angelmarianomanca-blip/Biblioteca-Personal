import type { TipoBloque } from '@/db/schema';
import { TIPOS_BLOQUE } from './estructura';

export interface RawEditorialBlock {
  tipo: TipoBloque;
  etiqueta: string | null;
  texto: string;
}

const VALID_TIPOS = new Set<string>(TIPOS_BLOQUE);

const DANGLING_END_WORD =
  /\b(a|al|ante|bajo|con|contra|de|del|desde|e|el|en|entre|es|esta|este|fue|ha|hacia|hasta|la|las|lo|los|ni|o|para|pero|por|que|se|sin|sobre|son|su|sus|u|un|una|unas|unos|y)$/i;

const VERSE_OR_NUMERIC_ONLY =
  /^[\d\s:;.,\-–—/()[\]ss.vV]+$/;

const ACRONYM_ONLY =
  /^[A-Z]{1,5}(\.[A-Z]{1,4}){1,5}\.?$|^[A-Z]{2,6}$/;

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

function hasUnbalancedDelimiters(text: string): boolean {
  let paren = 0;
  let bracket = 0;
  for (const ch of text) {
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    if (paren < 0 || bracket < 0) return true;
  }
  if (paren !== 0 || bracket !== 0) return true;
  const quotes = (text.match(/"/g) || []).length;
  if (quotes % 2 === 1) return true;
  return false;
}

/**
 * Validación estricta para decidir si una línea independiente es realmente un subtítulo
 * navegable y digno del índice lateral (cero falsos positivos con versículos o líneas partidas).
 */
export function isValidEditorialSubtitle(raw: string): boolean {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (text.length < 4 || text.length > 82) return false;
  if (VERSE_OR_NUMERIC_ONLY.test(text)) return false;
  if (ACRONYM_ONLY.test(text)) return false;
  if (hasUnbalancedDelimiters(text)) return false;

  // Rechazar si empieza con minúscula o puntuación no editorial
  if (!/^[A-ZÁÉÍÓÚÑ0-9¿¡]/.test(text)) return false;
  // Rechazar referencias bíblicas cortas tipo "Ef. 2:1-10" o "Col. 3:15" o "1:3-5; 2:1"
  if (/^(?:[1-3]\s+)?[A-ZÁÉÍÓÚÑ][a-z]{1,4}\.?\s*\d{1,3}\s*:\s*\d/.test(text)) return false;
  // Rechazar líneas que terminan en conector/artículo/preposición (son cortes de oración)
  if (DANGLING_END_WORD.test(text)) return false;
  // Rechazar líneas con punto interno seguido de otra oración ("Cristo. 14 Porque él...")
  if (/[.!?]\s+[A-ZÁÉÍÓÚÑ0-9]/.test(text) && !/^\d{1,2}\.\d{1,2}/.test(text) && !/^[IVXLCDM]{1,5}\.\s/.test(text) && !/^[A-Z]\.\s/.test(text)) {
    return false;
  }
  // Rechazar puntuación final de oración normal (excepto signo de interrogación en títulos breves)
  if (/[.,;:]$/.test(text)) return false;

  const words = text.split(/\s+/);
  if (words.length > 11) return false;

  // Subtítulos numerados o incisos en mayúscula: "1.1 ...", "2.3.1 ...", "A. ...", "I. ..."
  if (/^\d{1,2}\.\d{1,2}(\.\d{1,2})?\s+[A-ZÁÉÍÓÚÑ]/.test(text)) return true;
  if (/^[IVXLCDM]{1,5}\.\s+[A-ZÁÉÍÓÚÑ].{3,75}$/.test(text)) return true;
  if (/^[A-H]\.\s+[A-ZÁÉÍÓÚÑ].{3,72}$/.test(text)) return true;

  // Encabezados editoriales conocidos
  if (
    /^(CONTEXTO(\s+B[ÍI]BLICO)?|REFLEXIONEMOS|PARA\s+MEDITAR(\s+Y\s+ESCRIBIR)?|RESUMEN(\s+DEL\s+CAP[ÍI]TULO.*)?|BOSQUEJO.*|TEMA\s+Y\s+BOSQUEJO|AUTOR\s+Y\s+FECHA|DESTINATARIOS|PROP[ÓO]SITO|ESTRUCTURA|APLICACI[ÓO]N(\s+Y\s+ORACI[ÓO]N)?|BIT[ÁA]CORA.*|ANCLAS\s+PARA.*|MODELO\s+DE\s+ORACI[ÓO]N.*|COMENTARIO\s+SOBRE.*|EXPOSICI[ÓO]N.*)$/i.test(
      text
    )
  ) {
    return true;
  }

  // Todo en MAYÚSCULAS con al menos 2 palabras o 6 letras reales (y sin comas)
  const lettersOnly = text.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '');
  if (
    lettersOnly.length >= 6 &&
    text === text.toUpperCase() &&
    !text.includes(',') &&
    words.length <= 9
  ) {
    return true;
  }

  // Subtítulo breve sin comas ni palabras iniciales de subordinación
  if (
    words.length >= 2 &&
    words.length <= 8 &&
    !text.includes(',') &&
    !/^(El|La|Los|Las|Un|Una|En|De|Por|Para|Con|Sin|Pero|Porque|Aunque|Cuando|Si|Según|Segun|Y|O|Que|Como|Quien|Quienes|Mientras|Entonces|Además|Ademas|Sin embargo|Así|Asi)\s/.test(
      text
    ) &&
    // Requerir que no parezca un fragmento verbal de oración partida
    !/\b(es|son|era|eran|fue|fueron|está|están|estaba|había|habia|tiene|tienen|puede|pueden|debe|deben|hace|hacen|dice|dicen|quiere|quieren|sabe|saben|quien|os|nos|les|le)\b/i.test(
      text
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Clasificador heurístico editorial de alta precisión (funciona 100% offline sin API key
 * y sirve además como pre-etiquetado para la pasada de IA).
 */
export function classifyBlockHeuristic(
  rawBlock: string,
  options?: { allowSubtitle?: boolean }
): RawEditorialBlock {
  const text = rawBlock.replace(/\s+/g, ' ').trim();
  if (!text) return { tipo: 'parrafo', etiqueta: null, texto: '' };

  // 1. Prácticas / Desafíos / Ejercicios / Actividades / Aplicación
  const practicaMatch = text.match(
    /^(pr[áa]ctica(?:\s+diaria|\s+\d+)?|ejercicio(?:\s+\d+)?|actividad(?:\s+\d+)?|desaf[ií]o(?:\s+pr[áa]ctico(?:\s+para\s+hoy)?|\s+del\s+d[ií]a|\s+\d+)?|aplicaci[oó]n(?:\s+pr[áa]ctica)?|para\s+practicar|tarea(?:\s+\d+)?|taller|pasos?\s+pr[áa]cticos?|manos\s+a\s+la\s+obra)\s*[:.\-—–]\s*(.+)$/i
  );
  if (practicaMatch) {
    return {
      tipo: 'practica',
      etiqueta: practicaMatch[1].trim(),
      texto: practicaMatch[2].trim(),
    };
  }

  // 2. Ejemplos / En la vida real / Casos prácticos
  const ejemploMatch = text.match(
    /^(en\s+la\s+vida\s+real(?:\s*[·\-–—]\s*ejemplo\s+aplicable)?|ejemplo(?:\s+aplicable|\s+\d+)?|caso\s+pr[áa]ctico(?:\s+\d+)?|caso\s+de\s+estudio(?:\s+\d+)?|ilustraci[oó]n(?:\s+\d+)?|por\s+ejemplo)\s*[:.\-—–]\s*(.+)$/i
  );
  if (ejemploMatch) {
    return {
      tipo: 'ejemplo',
      etiqueta: ejemploMatch[1].trim(),
      texto: ejemploMatch[2].trim(),
    };
  }

  // 3. Oración / Plegaria
  const oracionMatch = text.match(
    /^(oraci[oó]n(?:\s+final|\s+del\s+d[ií]a|\s+inicial|\s+de\s+cierre(?:\s+de\s+etapa)?)?|plegaria)\s*[:.\-—–]\s*(.+)$/i
  );
  if (oracionMatch) {
    return {
      tipo: 'oracion',
      etiqueta: oracionMatch[1].trim(),
      texto: oracionMatch[2].trim(),
    };
  }

  // 4. Comentarios / Reflexiones / Análisis / Respuesta / Evaluación / Objeción
  const comentarioMatch = text.match(
    /^(comentario(?:\s+\d+)?|reflexi[oó]n(?:\s+del\s+d[ií]a|\s+\d+)?|an[áa]lisis|observaci[oó]n\s+editorial|meditaci[oó]n|pensamiento(?:\s+clave)?|para\s+reflexionar|respuesta|evaluaci[oó]n|objeci[oó]n)\s*[:.\-—–]\s*(.+)$/i
  );
  if (comentarioMatch) {
    return {
      tipo: 'comentario',
      etiqueta: comentarioMatch[1].trim(),
      texto: comentarioMatch[2].trim(),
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

  // 6. Definiciones / Concepto / Glosario / Abreviaturas (ej. "A.R.V. — American Revised Version")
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
  const abbrevDefMatch = text.match(
    /^([A-Z]{1,4}(?:\.[A-Z]{1,4}){1,4}\.?|[A-Z]{2,5}(?:[a-z]{1,3})?)\s+(?:[—–\-:]\s*)?([A-ZÁÉÍÓÚÑ][a-zA-ZáéíóúñÁÉÍÓÚÑ\s,.'()\-]{8,140})$/
  );
  if (
    abbrevDefMatch &&
    abbrevDefMatch[1].length <= 10 &&
    !/^(El|La|Los|Las|En|De|Por|Un|Una|Al|Del|Con|Sin|Por|Pero|Para|Que|Quien|Como|Dios|Cristo|Pablo|Pedro|Juan|Jesús|Señor)$/i.test(
      abbrevDefMatch[1]
    ) &&
    text.length <= 160
  ) {
    return {
      tipo: 'definicion',
      etiqueta: abbrevDefMatch[1].trim(),
      texto: abbrevDefMatch[2].trim(),
    };
  }

  // 7. Citas / Texto base / Versículos / Epígrafes
  const citaPrefixMatch = text.match(
    /^(texto\s+base(?:\s+[A-ZÁÉÍÓÚÑ0-9\s:;\-–—]+)?|cita|vers[ií]culo(?:\s+clave|\s+del\s+d[ií]a)?|lectura\s+b[ií]blica|ep[ií]grafe|frase\s+clave)\s*[:.\-—–]\s*(.+)$/i
  );
  if (citaPrefixMatch) {
    return {
      tipo: 'cita',
      etiqueta: citaPrefixMatch[1].trim(),
      texto: citaPrefixMatch[2].trim(),
    };
  }
  // Cita textual o pull-quote entre comillas «...» o "..."
  if (
    (/^[«"“]/.test(text) &&
      /[»"”](\s*\([^)]{2,60}\)|\s*[—–\-·]\s*.{2,60})?\.?$/.test(text)) ||
    /^[«"“].+[»"”]$/.test(text)
  ) {
    // Si es una frase reflexiva corta sin paréntesis de referencia, lucirla como pull-quote
    const hasCitationRef =
      /\([^)]*\d+:\d+[^)]*\)|\b\d+:\d+\b|[—–-]\s*[A-ZÁÉÍÓÚÑ]/.test(text);
    if (!hasCitationRef && text.length >= 40 && text.length <= 240) {
      return { tipo: 'comentario', etiqueta: 'Reflexión clave', texto: text };
    }
    return { tipo: 'cita', etiqueta: 'Cita destacada', texto: text };
  }

  // 8. Listas (viñetas, 01 / 02 preguntas, o numeración 1. / a.)
  if (/^([•●▪▸‣\-–—*]\s+|\d{1,2}[).]\s+|[a-z][).]\s+|\d{2}\s+[¿¡A-ZÁÉÍÓÚÑ])/.test(text)) {
    const cleanItem = text.replace(/^[•●▪▸‣\-–—*]\s+/, '').trim();
    return { tipo: 'lista', etiqueta: null, texto: cleanItem };
  }

  // 9. Subtítulos (SOLO si está permitido y pasa validación estricta)
  if (options?.allowSubtitle !== false && isValidEditorialSubtitle(text)) {
    return { tipo: 'subtitulo', etiqueta: null, texto: text };
  }

  return { tipo: 'parrafo', etiqueta: null, texto: text };
}

interface AiClassificationItem {
  i: number;
  tipo: string;
  etiqueta?: string | null;
}

const SYSTEM_PROMPT = `Sos un director editorial y maquetador de libros de alta gama (estilo editorial impreso contemporáneo).
Tu tarea es clasificar cada bloque de texto extraído de un PDF en su rol editorial exacto para una plantilla limpia, estructurada y elegante.

Tipos válidos (usá SOLO uno de estos valores exactos):
- "titulo": título principal de capítulo, día, parte o unidad (nivel 1 del índice).
- "subtitulo": subtítulo o encabezado real de subsección dentro del capítulo (nivel 2 del índice).
- "parrafo": texto narrativo o expositivo normal.
- "cita": cita textual, pasaje bíblico, texto base, versículo o epígrafe.
- "ejemplo": ejemplo ilustrativo, historia de la vida real, caso práctico o caso de estudio.
- "practica": ejercicio, práctica, desafío diario, pregunta de aplicación o tarea para el lector.
- "comentario": frase clave destacada (pull-quote), reflexión editorial, análisis o síntesis memorable.
- "nota": nota aclaratoria, advertencia, consejo, tip o recuadro importante.
- "definicion": definición formal, abreviatura, glosario o concepto clave.
- "lista": ítem de lista numerada, pregunta de reflexión o viñeta.
- "oracion": oración o plegaria.

Reglas estrictas de calidad editorial:
1. JAMÁS clasifiques como "titulo" ni "subtitulo" números sueltos, referencias bíblicas aisladas (ej. "5:27", "Ef. 2:4"), fragmentos de oración partidos (ej. terminados en "de", "la", "y", "para"), ni ítems de lista en minúscula (ej. "c. Conecta..."). Esos van como "parrafo" o "lista".
2. Elegí con criterio: los subtítulos deben ser pocos, claros y realmente estructurales para que el índice sea útil y limpio.
3. Si detectás una frase poderosa y breve de síntesis (entre 50 y 220 caracteres), podés marcarla como "comentario" con etiqueta "Reflexión clave" para destacarla visualmente.
4. Respondé EXCLUSIVAMENTE JSON válido: {"items":[{"i":0,"tipo":"...","etiqueta":null}]}
5. Conservá TODOS los índices "i" recibidos, sin omitir ni reordenar ninguno.`;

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
            const candidate = result[it.i];
            const nextTipo = it.tipo as TipoBloque;
            // Salvaguarda anti-basura: nunca dejar que la IA promueva basura a subtítulo
            if (nextTipo === 'subtitulo' && !isValidEditorialSubtitle(candidate.texto)) {
              continue;
            }
            candidate.tipo = nextTipo;
            if (typeof it.etiqueta === 'string' && it.etiqueta.trim().length > 0) {
              candidate.etiqueta = it.etiqueta.trim().slice(0, 48);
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
