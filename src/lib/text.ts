/** Apostrof va katta-kichik harf farqini yo‘qotadi: «o'rta», «o‘rta» va «orta» bir xil topiladi. */
export const fold = (s: string) => s.toLowerCase().replace(/[‘’'`ʻʼ]/g, '');

const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', ъ: '', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
/** «Qo‘shma sonlar (1-qism)» -> qoshma-sonlar-1-qism */
export const slugify = (s: string) => fold(s).replace(/\$[^$]*\$/g, ' ').replace(/[а-яёўқғҳ]/g, c => CYR[c] ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

export const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('ru-RU') : '–');
