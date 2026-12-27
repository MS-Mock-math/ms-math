type Downloads = { save: (f: { filename: string; data: Blob }) => Promise<unknown> };
const host = () => (window as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;

/** Faylni saqlaydi. Claude artifact ichida oddiy havola bloklanadi, u yerda o‘z yo‘li bor. */
export async function download(filename: string, data: Blob): Promise<void> {
  const c = host();
  if (c?.use) {
    const d = (await c.use('downloads')) as Downloads | null;
    if (!d) throw new Error('downloads yo‘q');
    await d.save({ filename, data });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
