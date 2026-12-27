import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { BOOK } from '@/data/book';
import { THEORY } from '@/data/theory';
import { VIDEOS } from '@/data/videos';
import type { Level, Question, QuizResult, QuizSession } from '@/types';
import { checkImport, parseCsv, SAMPLE_JSON } from './importer';
import { parseLocation } from './links';
import { gradeSession, pickQuestions, prepare, shown, solvedByTopic, streak, summary, xpOf } from './quiz';
import { slugify } from './text';

type Raw = { id: string; d: Level; q: string; o: string[]; c: number; e?: string; f?: unknown };
const raw = (slug: string) => JSON.parse(readFileSync(`src/data/bank/${slug}.json`, 'utf8')) as Raw[];
/** kitob bazasi ochiq repoda yo‘q: qoidalar yasama savollarda sinaladi */
const fake: Question[] = Array.from({ length: 90 }, (_, i) => ({ id: `q${i}`, topicId: 't', level: ((i % 3) + 1) as Level, q: `$${i}+1$`, options: [`${i}`, `${i + 1}`, `${i + 2}`, `${i + 3}`], correct: (i * 7) % 4, explanation: 'yechim' }));
const topic = BOOK.find(t => t.slug === 'logarifm')!;
const texOf = (s: string) => [...s.matchAll(/\$([^$]+)\$/g)].map(m => m[1]!);
const bad: string[] = [];
const ok = (tex: string) => { try { katex.renderToString(tex, { throwOnError: true, strict: 'ignore' }); } catch { bad.push(tex); } };

describe('savollar bazasi', () => {
  it.skipIf(!existsSync('src/data/bank'))('104 mavzu, 22 mingdan ortiq savol: soni, variantlari va formulalari to‘g‘ri', () => {
    const ids = new Set<string>();
    expect(BOOK.filter(t => t.subject === 'Algebra').map(t => t.no)).toEqual(Array.from({ length: 102 }, (_, i) => i + 1));
    expect(new Set(BOOK.map(t => t.slug)).size).toBe(BOOK.length);
    for (const t of BOOK) {
      const b = raw(t.slug);
      expect(b.length, t.slug).toBe(t.count);
      expect(t.levels, t.slug).toEqual([1, 2, 3].map(l => b.filter(q => q.d === l).length));
      expect(Math.min(...t.levels), t.slug).toBeGreaterThanOrEqual(20);
      ok(t.formula);
      texOf(t.title + t.description).forEach(ok);
      for (const q of b) {
        ids.add(q.id);
        if (new Set(q.o.map(s => s.trim())).size !== 4 || !(q.c in q.o)) bad.push(`${t.slug} ${q.id} variant`);
        for (const s of [q.q, ...q.o, q.e ?? '']) {
          if ((s.match(/\$/g) ?? []).length % 2) bad.push(`${t.slug} ${s}`);
          texOf(s).forEach(ok);
        }
      }
    }
    expect(bad).toEqual([]);
    expect(ids.size).toBe(BOOK.reduce((s, t) => s + t.count, 0));
  }, 180_000);
  it('nazariya va videolar mavjud mavzularga bog‘langan', () => {
    const slugs = new Set(BOOK.map(t => t.slug));
    [...THEORY, ...VIDEOS].forEach(x => expect(slugs.has(x.slug), x.slug).toBe(true));
    for (const t of THEORY) [...t.formulas.map(f => f.tex), t.mistake.wrong, t.mistake.right, ...[t.lead, t.attention, t.mistake.why].flatMap(texOf)].forEach(ok);
    VIDEOS.forEach(v => ok(v.formula));
    expect(bad).toEqual([]);
  });
});

describe('test tuzish', () => {
  const b = fake;
  it.each([5, 10, 15, 20])('aralash: %i ta takrorlanmas savol, osondan qiyinga', n => {
    const q = pickQuestions(b, n, 0, new Set());
    expect(new Set(q.map(x => x.id)).size).toBe(n);
    expect(q.map(x => x.level)).toEqual(q.map(x => x.level).sort());
  });
  it('bir darajada savol yetmasa ham test to‘ladi', () => {
    const few = [...b.filter(q => q.level === 1).slice(0, 12), ...b.filter(q => q.level === 3).slice(0, 1)];
    expect(pickQuestions(few, 10, 0, new Set())).toHaveLength(10);
  });
  it('tanlangan darajadan chiqmaydi va avval yechilmaganini beradi', () => {
    const hard = b.filter(q => q.level === 3), solved = new Set(hard.slice(0, hard.length - 10).map(q => q.id));
    expect(pickQuestions(b, 10, 3, solved).every(x => x.level === 3 && !solved.has(x.id))).toBe(true);
  });
});

describe('natija', () => {
  const day = 86_400_000, noon = new Date(2026, 11, 26, 12).getTime();
  it('variantlar aralashganda ham javob o‘sha matn; javob oldindan bilinmaydi; XP qoidasi', () => {
    const src = fake.filter(q => q.level === 3).slice(0, 5);
    const s: QuizSession = { id: 'x', config: { topicId: topic.id, count: 5, level: 3, timed: true }, title: 't', questions: src.map((q, i) => prepare(q, i === 0)), index: 0, startedAt: noon, endsAt: noon + 6e5 };
    expect(s.questions.every(q => q.correct === -1 && q.explanation === '')).toBe(true);
    s.questions = s.questions.map((q, i) => {
      const correct = shown(q, src[i]!.correct)!;
      expect(q.options[correct]).toBe(src[i]!.options[src[i]!.correct]);
      return { ...q, correct, picked: i < 3 ? correct : i === 3 ? (correct + 1) % 4 : null };
    });
    expect(s.questions.map(q => xpOf(s, q))).toEqual([0, 15, 15, 15, 15]);
    expect(xpOf({ endsAt: null }, s.questions[1]!)).toBe(0);
    const r = gradeSession(s, { at: noon, seconds: 600, xp: 30 });
    expect(r).toMatchObject({ correct: 3, total: 5, xp: 30, seconds: 600, timed: true });
    expect(solvedByTopic([r, r]).get(topic.id)!.size).toBe(3);
    expect(summary([r], noon)).toMatchObject({ xp: 30, tests: 1, accuracy: 60 });
  });
  it('kundalik seriya', () => {
    expect(streak([], noon)).toBe(0);
    expect(streak([noon, noon - day, noon - 2 * day], noon)).toBe(3);
    expect(streak([noon - day], noon)).toBe(1);
    expect(streak([noon - 2 * day], noon)).toBe(0);
    expect(summary([] as QuizResult[]).accuracy).toBe(0);
  });
});

describe('admin yordamchilari', () => {
  it('slug', () => {
    expect(slugify('Kvadrat tenglamalar')).toBe('kvadrat-tenglamalar');
    expect(slugify('Qo‘shish formulalari ($\\sin(\\alpha)$)')).toBe('qoshish-formulalari');
    expect(slugify("Bo'linish — 2-qism!")).toBe('bolinish-2-qism');
    expect(slugify('Ўрта қиймат')).toBe('orta-qiymat');
  });
  it('namuna fayl xatosiz o‘tadi', async () => {
    const c = await checkImport(SAMPLE_JSON, 'T');
    expect(c.errors).toEqual([]);
    expect(c.valid).toHaveLength(3);
    expect(c.valid[0]).toMatchObject({ topicId: 'T', level: 1, correct: 0 });
  });
  it('CSV: qo‘shtirnoq, nuqtali vergul, harfli javob', async () => {
    expect(parseCsv('a,b\n"x, y","1 ""q"""')).toEqual([{ a: 'x, y', b: '1 "q"' }]);
    const c = await checkImport("difficulty;question_latex;option_a;option_b;option_c;option_d;correct;explanation_latex\r\nO'rta;\"$2+2$\";$4$;$5$;$6$;$7$;A;\"bir\nikki\"\r\n", 'T');
    expect(c.errors).toEqual([]);
    expect(c.valid[0]).toMatchObject({ level: 2, correct: 0, options: ['$4$', '$5$', '$6$', '$7$'], explanation: 'bir\nikki' });
  });
  it('xatolar qatori bilan aytiladi', async () => {
    const base = { difficulty: 'Oson', question_latex: '$1$', options: ['1', '2', '3', '4'], correct_index: 0 };
    const c = await checkImport(JSON.stringify([base, { ...base, options: ['1', '1', '2', '3'] }, { ...base, correct_index: 4 }, { ...base, difficulty: 'zo‘r' }, { ...base, question_latex: '$\\frac{1$' }, { ...base, question_latex: '$5' }, base]), 'T');
    expect(c.valid).toHaveLength(1);
    expect(c.errors.map(e => e.row)).toEqual([2, 3, 4, 5, 6, 7]);
    expect((await checkImport('[{"a": "\\frac"', 'T')).errors[0]!.text).toMatch(/JSON o‘qilmadi/);
  });
});

it('havolalar', () => {
  expect(parseLocation('/mavzu/kvadrat-tenglamalar', '')).toEqual({ tab: 'mavzular', topic: 'kvadrat-tenglamalar' });
  expect(parseLocation('/', '#kvadrat-tenglamalar')).toEqual({ tab: 'mavzular', topic: 'kvadrat-tenglamalar' });
  expect(parseLocation('/', '#logarifmlar').topic).toBe('logarifm'); // birinchi versiya manzili
  expect(parseLocation('/admin', '')).toEqual({ tab: 'admin', topic: null });
  expect(parseLocation('/admin', '#reyting').tab).toBe('reyting');
  expect(parseLocation('/', '#access_token=abc&type=recovery')).toEqual({ tab: 'bosh', topic: null });
  expect(parseLocation('/', '#%E0%A4%A')).toEqual({ tab: 'bosh', topic: null });
});
