/** Nusxa eskirgan: hali olinmagan yoki 7 kundan oshgan */
export const stale = (at: string | null | undefined, now = Date.now()) => !at || now - +new Date(at) > 7 * 864e5;

/** Brauzer siqa olmasa, fayl oddiy .json bo‘lib qoladi */
export async function gzip(text: string): Promise<{ blob: Blob; zipped: boolean }> {
  const raw = new Blob([text], { type: 'application/json' });
  if (typeof CompressionStream === 'undefined') return { blob: raw, zipped: false };
  const blob = await new Response(raw.stream().pipeThrough(new CompressionStream('gzip'))).blob();
  return { blob: new Blob([blob], { type: 'application/gzip' }), zipped: true };
}
