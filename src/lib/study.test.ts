import { describe, expect, it } from 'vitest';
import { parseLocation } from './links';
import type { MockBlock } from './mock';
import { firstName, topicStates } from './progress';
import type { QuizResult } from '@/types';
import { ball, byTopic, dayName, grade, left, level, rankWeak, when } from './study';

describe('daraja', () => {
  it('rasmiy chegaralar', () => expect([75, 70, 69.9, 65, 64.9, 60, 59.9, 55, 54.9, 50, 49.9, 46, 45.9, null].map(grade)).toEqual(['A+', 'A+', 'A', 'A', 'B+', 'B+', 'B', 'B', 'C+', 'C+', 'C', 'C', null, null]));
  it('eng kam xom ball', () => expect([level(46.4, 12, 14), level(46.4, 14, 14), level(71, 40, 14), level(45.9, 20, 14), level(null, 20, 14)]).toEqual([null, 'C', 'A+', null, null]));
  it('ball yozuvi', () => expect([ball(50), ball(64.9)]).toEqual(['50,0', '64,9']));
});
describe('mavzular kesimi', () => {
  const b = (slot: number, topicSlug: string | null) => ({ variantId: 7, slot, topicSlug, topic: 'Stereometriya' }) as MockBlock;
  const it_ = (ok: boolean, v = false) => ({ ok, key: '', void: v });
  it('33–35 va a/b bandlar o‘z topshirig‘iga qo‘shiladi, buzuq savol sanalmaydi', () => {
    const r = byTopic([b(1, 'foizlar'), b(33, null), b(36, 'foizlar'), b(5, 'logarifm')], { correct: 0, total: 0, items: { '7:1': it_(true), '7:33': it_(false), '7:34': it_(true), '7:35': it_(false), '7:36a': it_(false), '7:36b': it_(true), '7:5': it_(false, true) } });
    expect(r).toEqual([{ slug: 'foizlar', name: null, total: 3, correct: 2 }, { slug: null, name: 'Stereometriya', total: 3, correct: 1 }]);
  });
  it('60% va undan yuqori zaif emas; ko‘p ball yo‘qotilgani tepada', () => expect(rankWeak([{ correct: 3, total: 5 }, { correct: 0, total: 1 }, { correct: 1, total: 4 }, { correct: 5, total: 5 }])).toEqual([{ correct: 1, total: 4 }, { correct: 0, total: 1 }]));
});
describe('vaqt', () => {
  const now = +new Date(2026, 11, 31, 20, 0);
  it('kun nomi', () => expect([new Date(2026, 11, 31, 21, 5), new Date(2027, 0, 1, 9, 0), new Date(2027, 0, 3, 10, 0), new Date(2026, 11, 30, 8, 0)].map(d => when(d.toISOString(), now))).toEqual(['bugun 21:05', 'ertaga 09:00', '3-yanvar 2027, 10:00', 'kecha 08:00']));
  it('faqat kun', () => expect([dayName('2027-01-01', now), dayName('2027-01-14', now)]).toEqual(['ertaga', '14-yanvar 2027']));
  it('qolgan vaqt', () => expect([left(90 * 60_000), left(86400_000 * 2 + 3600_000), left(45_000), left(-5)]).toEqual(['1 soat 30 daqiqa', '2 kun 1 soat', '45 soniya', '0 soniya']));
});
describe('havolalar', () => {
  it('guruh va yangi sahifalar', () => {
    expect(parseLocation('/', '#guruh-ab3xyz')).toEqual({ tab: 'vazifalar', topic: null, code: 'AB3XYZ' });
    expect(parseLocation('/', '#jonli').tab).toBe('jonli');
    expect(parseLocation('/', '#foizlar')).toEqual({ tab: 'mavzular', topic: 'foizlar' });
  });
});
describe('bosh sahifa', () => {
  it('ism familiyadan ajratiladi', () => expect(['Ochilov Azimjon', 'Azimjon Ochilov', 'Karimova Malika Anvar qizi', 'Ali'].map(firstName)).toEqual(['Azimjon', 'Azimjon', 'Malika', 'Ali']));
  it('xarita: oxirgi ikki test, mockdagi zaif mavzu qayta yechilsa yangilanadi', () => {
    const r = (topicId: string, correct: number, at: number): QuizResult => ({ id: topicId + at, topicId, total: 10, correct, xp: 0, seconds: 1, at, solved: [] });
    const m = topicStates([r('a', 1, 1), r('a', 8, 2), r('a', 9, 3), r('b', 6, 1), r('c', 9, 1)], new Set(['c', 'd']), x => x);
    expect([...m].sort()).toEqual([['a', 'good'], ['b', 'weak'], ['c', 'good'], ['d', 'weak']]);
  });
});
