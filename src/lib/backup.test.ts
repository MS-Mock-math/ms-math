import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { gzip, stale } from './backup';

describe('zaxira nusxa', () => {
  it('7 kundan keyin eskiradi', () => {
    const now = +new Date('2026-12-27T12:00:00Z');
    expect(stale(null, now)).toBe(true);
    expect(stale('2026-12-21T12:00:00Z', now)).toBe(false);
    expect(stale('2026-12-20T11:00:00Z', now)).toBe(true);
  });
  it('siqilgan fayl aynan o‘zi bo‘lib ochiladi', async () => {
    const text = JSON.stringify({ a: 'o‘quvchi «$\\sqrt{2}$»', n: [1, 2] });
    const { blob, zipped } = await gzip(text);
    expect(zipped).toBe(true);
    expect(gunzipSync(Buffer.from(await blob.arrayBuffer())).toString('utf8')).toBe(text);
  });
});
