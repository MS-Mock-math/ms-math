import type { Level, QuestionInput } from '@/types';
import { fold } from './text';

/** Matndagi formula xatolari: juft bo‘lmagan $ yoki KaTeX o‘qiy olmaydigan buyruq */
export async function texError(...texts: string[]): Promise<string | null> {
  const katex = (await import('katex')).default;
  for (const t of texts) {
    if ((t.match(/(?<!\\)\$/g) ?? []).length % 2) return '$ belgisi juft emas';
    for (const m of t.matchAll(/\$([^$]+)\$/g)) {
      try {
        katex.renderToString(m[1]!, { throwOnError: true, strict: 'ignore' });
      } catch {
        return `formula xato: ${m[1]!.slice(0, 40)}`;
      }
    }
  }
  return null;
}

const LEVELS: Record<string, Level> = { oson: 1, easy: 1, 1: 1, orta: 2, orta_: 2, medium: 2, 2: 2, qiyin: 3, hard: 3, 3: 3 };

/** RFC 4180: qo‘shtirnoq, qator ichidagi vergul va yangi qator; ajratuvchi , yoki ; */
export function parseCsv(text: string): Record<string, string>[] {
  const src = text.replace(/^\uFEFF/, ''), line = src.split(/\r?\n/, 1)[0] ?? '';
  const sep = (line.match(/;/g) ?? []).length > (line.match(/,/g) ?? []).length ? ';' : ',';
  const rows: string[][] = [[]];
  let cell = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (q) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else q = false;
    } else if (c === '"' && !cell) q = true;
    else if (c === sep) { rows.at(-1)!.push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1)!.push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1)!.push(cell);
  const [head, ...body] = rows.filter(r => r.some(x => x.trim()));
  if (!head) return [];
  const keys = head.map(h => h.trim().toLowerCase());
  return body.map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

export interface ImportCheck { valid: QuestionInput[]; errors: { row: number; text: string }[] }

/** JSON massiv yoki CSV ni tekshiradi. Xato qatorlar sababi bilan qaytadi, to‘g‘rilari yuklashga tayyor. */
export async function checkImport(text: string, topicId: string): Promise<ImportCheck> {
  const src = text.trim();
  let rows: unknown[];
  if (/^[[{]/.test(src)) {
    let data: unknown;
    try {
      data = JSON.parse(src);
    } catch (e) {
      return { valid: [], errors: [{ row: 0, text: `JSON o‘qilmadi: ${(e as Error).message}. Eslatma: JSON ichida \\ belgisi ikki marta yoziladi, masalan \\\\frac` }] };
    }
    rows = Array.isArray(data) ? data : Array.isArray((data as { questions?: unknown[] }).questions) ? (data as { questions: unknown[] }).questions : [data];
  } else rows = parseCsv(src);
  const valid: QuestionInput[] = [], errors: ImportCheck['errors'] = [];
  const seen = new Set<string>();
  for (const [i, raw] of rows.entries()) {
    const bad = (t: string) => errors.push({ row: i + 1, text: t });
    if (!raw || typeof raw !== 'object') { bad('savol obyekt emas'); continue; }
    const r = raw as Record<string, unknown>, s = (k: string) => (r[k] === undefined || r[k] === null ? '' : String(r[k]).trim());
    const q = s('question_latex') || s('question');
    const options = Array.isArray(r.options) ? r.options.map(x => String(x ?? '').trim()) : ['a', 'b', 'c', 'd'].map(k => s(`option_${k}`));
    const level = LEVELS[fold(s('difficulty'))];
    const mark = s('correct_index') || s('correct'), letter = 'ABCD'.indexOf(mark.toUpperCase());
    const correct = mark && letter >= 0 ? letter : /^[0-3]$/.test(mark) ? Number(mark) : -1;
    const explanation = s('explanation_latex') || s('explanation');
    if (!q) { bad('savol matni (question_latex) yo‘q'); continue; }
    if (options.length !== 4 || options.some(o => !o)) { bad('4 ta variant kerak'); continue; }
    if (new Set(options).size !== 4) { bad('variantlar takrorlangan'); continue; }
    if (correct < 0) { bad('correct_index 0 dan 3 gacha (yoki A–D) bo‘lsin'); continue; }
    if (!level) { bad('difficulty: Oson, O‘rta yoki Qiyin'); continue; }
    const err = await texError(q, ...options, explanation);
    if (err) { bad(err); continue; }
    if (seen.has(q + options.join())) { bad('fayl ichida takrorlangan savol'); continue; }
    seen.add(q + options.join());
    valid.push({ topicId, level, q, options, correct, explanation, fig: null, source: s('source') || null });
  }
  return { valid, errors };
}

export const SAMPLE_JSON = JSON.stringify([
  { difficulty: 'Oson', question_latex: 'Tenglamani yeching: $x^2=16$', options: ['$\\pm4$', '$4$', '$-4$', '$\\pm8$'], correct_index: 0, explanation_latex: 'Ildiz chiqaramiz: $x=\\pm\\sqrt{16}$.\n$x=4$ yoki $x=-4$.' },
  { difficulty: 'O‘rta', question_latex: '$x^2-5x+6=0$ tenglama ildizlari yig‘indisini toping.', options: ['$-5$', '$6$', '$5$', '$1$'], correct_index: 2, explanation_latex: 'Viyet teoremasi: $x_1+x_2=5$.' },
  { difficulty: 'Qiyin', question_latex: 'Hisoblang: $\\frac{\\sqrt{3+2\\sqrt2}}{1+\\sqrt2}$', options: ['$\\sqrt2$', '$1$', '$2$', '$\\frac{1}{2}$'], correct_index: 1, explanation_latex: '$3+2\\sqrt2=(1+\\sqrt2)^2$, demak surat va maxraj teng.' },
], null, 2);
