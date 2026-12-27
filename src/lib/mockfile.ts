import type { MockFileVariant } from '@/services/mock';
import { canon } from './answer';
import { parts } from './mock';

/** Mock faylini tekshiradi: {"variants":[{title, held_on, blocks:[{slot, kind, topic, content:{q,o,items,img}, key}]}]} */
export function checkMock(text: string): { ok: MockFileVariant[]; errors: string[] } {
  let raw: { variants?: MockFileVariant[] };
  try { raw = JSON.parse(text) as typeof raw; } catch (e) { return { ok: [], errors: [`JSON o‘qilmadi: ${(e as Error).message}`] }; }
  if (!Array.isArray(raw?.variants) || !raw.variants.length) return { ok: [], errors: ['Faylda «variants» ro‘yxati yo‘q.'] };
  const ok: MockFileVariant[] = [], errors: string[] = [];
  raw.variants.forEach((v, i) => {
    const name = typeof v?.title === 'string' && v.title.trim() ? v.title.trim() : `${i + 1}-variant`;
    const bad: string[] = [];
    if (!v?.title?.trim()) bad.push('nomi yo‘q');
    if (v?.held_on && !/^\d{4}-\d\d-\d\d$/.test(v.held_on)) bad.push('sana YYYY-OO-KK ko‘rinishida bo‘lsin');
    const seen = new Set<number>();
    for (const b of Array.isArray(v?.blocks) ? v.blocks : []) {
      const n = `${b?.slot}-topshiriq`, s = b?.slot;
      const kind = s === 33 ? 'match' : s >= 36 ? 'open' : 'mcq';
      if (!Number.isInteger(s) || s < 1 || s > 45 || s === 34 || s === 35 || seen.has(s)) { bad.push(`${n}: raqami noto‘g‘ri yoki takror`); continue; }
      seen.add(s);
      if (b.kind !== kind) bad.push(`${n}: turi ${kind} bo‘lsin`);
      if (!b.content?.q?.trim()) bad.push(`${n}: matni yo‘q`);
      const o = b.content?.o ?? [], letters = 'ABCDEF'.slice(0, kind === 'mcq' ? 4 : 6);
      if (kind !== 'open' && o.length !== letters.length) bad.push(`${n}: ${letters.length} ta variant kerak`);
      if (kind !== 'mcq' && b.content?.items?.length !== parts(s).length) bad.push(`${n}: ${parts(s).length} ta band kerak`);
      for (const p of parts(s)) {
        const k = b.key?.[p];
        if (typeof k !== 'string' || !k.trim()) bad.push(`${p}: kalit yo‘q`);
        else if (kind !== 'open' && !(k.length === 1 && letters.includes(k))) bad.push(`${p}: kalit ${letters[0]}–${letters.at(-1)} bo‘lsin`);
        else if (kind === 'open' && !canon(k).n) bad.push(`${p}: kalit tushunarsiz`);
      }
    }
    if (seen.size !== 43) bad.push(`${43 - seen.size} ta topshiriq yetishmaydi`);
    if (bad.length) errors.push(`${name}: ${bad.slice(0, 3).join('; ')}${bad.length > 3 ? ` va yana ${bad.length - 3} ta xato` : ''}`);
    else ok.push({ ...v, title: name, held_on: v.held_on || null });
  });
  if (new Set(ok.map(v => v.title)).size !== ok.length) return { ok: [], errors: ['Ikki variantning nomi bir xil.'] };
  return { ok, errors };
}
