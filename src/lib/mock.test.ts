import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { canon, preview } from './answer';
import { checkMock } from './mockfile';
import { ids, label, mixedRefs, newSession, optionOrder, parts, progress, spent, state, topicRefs } from './mock';

const same = (key: string, typed: string) => {
  const a = canon(key), b = canon(typed);
  return a.v !== null && b.v !== null ? Math.abs(a.v - b.v) < 1e-6 * Math.max(1, Math.abs(a.v)) : a.n !== '' && a.n === b.n;
};
describe('ochiq javob', () => {
  it.each([
    ['$\\frac{3\\sqrt{6}}{4}$', '3√6/4'], ['$\\frac{3\\sqrt{6}}{4}$', '3 sqrt(6) / 4'], ['9,1', '9.1'], ['$45^\\circ$', '45°'], ['$45^\\circ$', '45'], ['$[-1; 3]$', '[−1;3]'], ['$(0; +\\infty )$', '(0; ∞)'],
    ['$0; \\frac{1}{2}$', '0,5; 0'], ['$\\operatorname{tg} \\frac{\\pi}{7}$', 'tg π/7'], ['$\\log_225$', 'log2(25)'], ['$-\\operatorname{arctg}3$', '-arctg 3'], ['4 : 1', '4:1'], ['10%', '10'], ['$y = \\frac{67x^2}{22500}$', '67x²/22500'],
    ['$\\frac{(4+\\ln 2)\\sqrt{2}}{2}$', '2√2+√2ln2/2'], ['$2\\sqrt{2}\\pi$', '2√2π'], ['$2+2\\ln 2$', '2+ln4'], ['$\\frac{18}{4+\\pi}$', '18/(π+4)'], ['$15\\sqrt{2}(3+\\sqrt{3})$', '15√2(3+√3)'],
  ])('%s = %s', (a, b) => expect(same(a, b)).toBe(true));
  it.each([['$\\frac{1}{2}$', '2'], ['$\\sqrt{3}$', '1,73'], ['$[-1; 3]$', '(-1;3)'], ['5', '-5'], ['5', ''], ['$2\\pi$', '2'], ['5', '5 dona']])('%s ≠ %s', (a, b) => expect(same(a, b)).toBe(false));
  it('ko‘rinishi KaTeX da ochiladi', () => {
    for (const s of ['3√6/4', '(2+√3)/5', '-7/2', 'tg(π/7)', '[-1;3]', '9,1', '√(2+√3)', '18/(4+π)', '10%']) expect(() => katex.renderToString(preview(s)!, { throwOnError: true, strict: 'ignore' }), s).not.toThrow();
    expect(preview('√(2+√3)')).toBe('\\sqrt{2+\\sqrt{3}}');
    expect(preview('2//')).toBeNull();
  });
});

describe('mock', () => {
  const slots = Array.from({ length: 45 }, (_, i) => i + 1).filter(n => n !== 34 && n !== 35);
  it('55 javob, holat va vaqt', () => {
    expect(slots.flatMap(parts)).toHaveLength(55);
    const s = newSession({ kind: 'variant', title: 'V', variantId: 7, refs: slots.map(x => [7, x]) }, true, 1000);
    expect(ids([7, 36])).toEqual(['7:36a', '7:36b']);
    s.answers['7:36a'] = { s: '5', v: 5, n: '5' };
    expect([state(s, [7, 36]), state(s, [7, 1])]).toEqual([1, 0]);
    s.answers['7:33'] = 'A';
    expect(progress(s)).toEqual({ done: 1, total: 45 });
    expect(spent(s, 1000 + 999 * 60_000)).toBe(9000);
  });
  it('aralash va mashq', () => {
    expect(mixedRefs([1, 2, 3], slots).map(r => r[1])).toEqual(slots);
    const t = topicRefs([1, 2, 3, 4, 5, 6], 8, 5);
    expect(new Set(t.map(r => r[0])).size).toBe(5);
  });
  it('fayl tekshiruvi', () => {
    const blocks = slots.map(n => n === 33 ? { slot: n, kind: 'match', topic: '', content: { q: 'q', o: [...'abcdef'], items: ['1', '2', '3'] }, key: { 33: 'A', 34: 'B', 35: 'F' } } : n > 35 ? { slot: n, kind: 'open', topic: '', content: { q: 'q', items: ['1', '2'] }, key: { [`${n}a`]: '1', [`${n}b`]: '$\\frac12$' } } : { slot: n, kind: 'mcq', topic: '', content: { q: 'q', o: [...'abcd'] }, key: { [n]: 'D' } });
    const v = { title: 'T', held_on: '2026-01-02', blocks };
    expect(checkMock(JSON.stringify({ variants: [v] }))).toMatchObject({ errors: [], ok: [{ title: 'T' }] });
    expect(checkMock(JSON.stringify({ variants: [{ ...v, blocks: blocks.slice(1) }] })).errors[0]).toMatch(/1 ta topshiriq yetishmaydi/);
    expect(checkMock(JSON.stringify({ variants: [{ ...v, blocks: blocks.map(b => (b.slot === 1 ? { ...b, key: { 1: 'E' } } : b)) }] })).errors[0]).toMatch(/A–D/);
    expect(checkMock('{').errors[0]).toMatch(/JSON/);
  });
});

describe('jonli mock tartibi', () => {
  const b = { variantId: 1, slot: 7, o: ['a1', 'b2', 'c3', 'd4'] };
  it('variantlar bir o‘quvchida doim bir xil, turli o‘quvchida turlicha', () => {
    expect(optionOrder(b, undefined)).toEqual([0, 1, 2, 3]);
    expect(optionOrder(b, 'ali')).toEqual(optionOrder(b, 'ali'));
    const all = Array.from({ length: 4000 }, (_, i) => optionOrder(b, `u${i}`));
    expect(all.every(o => [...o].sort().join() === '0,1,2,3')).toBe(true);
    for (const place of [0, 1, 2, 3]) for (const k of [0, 1, 2, 3]) expect(Math.abs(all.filter(o => o[place] === k).length / 4000 - 0.25)).toBeLessThan(0.04);
    expect(optionOrder({ ...b, o: ['1', '2', '3', 'hammasi'] }, 'ali')).toEqual([0, 1, 2, 3]);
  });
  it('raqam o‘rniga qarab beriladi', () => {
    const refs: [number, number][] = [[1, 3], [1, 1], [1, 2], [1, 33], [1, 40], [1, 36]];
    expect(refs.map((r, i) => label({ kind: 'live', refs }, r, i))).toEqual(['1', '2', '3', '33–35', '36', '40']);
    expect(refs.map((r, i) => label({ kind: 'variant', refs }, r, i))[0]).toBe('3');
  });
});
