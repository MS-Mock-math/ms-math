import raw from './topics.json';
import type { Figure, Level, Question, Subject, Topic } from '@/types';

type RawTopic = { id: string; slug: string; no: number; title: string; subject: string; section: string; description: string; formula: string; count: number; lv: number[] };
type RawQuestion = { id: string; d: number; q: string; o: string[]; c: number; e?: string; f?: Figure; s?: string };

/** Kitobning 102 mavzusi va geometriya boblari */
export const BOOK: Topic[] = (raw as RawTopic[]).map(t => ({ id: t.id, slug: t.slug, no: t.no, title: t.title, subject: t.subject as Subject, section: t.section, description: t.description, formula: t.formula, published: true, count: t.count, levels: t.lv as [number, number, number] }));

const files = import.meta.glob<{ default: RawQuestion[] }>('./bank/*.json');

/**
 * Mavzu savollari, faqat mahalliy sinov rejimi uchun. src/data/bank papkasi javoblari bilan birga maxfiy saqlanadi:
 * u ochiq repoga va jonli saytga qo‘yilmaydi. Papka bo‘lmasa, ro‘yxat bo‘sh qaytadi.
 */
export async function loadBank(t: Pick<Topic, 'slug' | 'id'>): Promise<Question[]> {
  const load = files[`./bank/${t.slug}.json`];
  if (!load) return [];
  return (await load()).default.map(r => ({ id: r.id, topicId: t.id, level: r.d as Level, q: r.q, options: r.o, correct: r.c, explanation: r.e ?? '', fig: r.f ?? null, source: r.s ?? null }));
}
