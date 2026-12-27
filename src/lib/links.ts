import type { Tab } from '@/types';

export const TELEGRAM_URL = 'https://t.me/MS_mock_Math';
export const TABS: { id: Exclude<Tab, 'admin'>; label: string }[] = [
  { id: 'bosh', label: 'Bosh sahifa' },
  { id: 'mavzular', label: 'Mavzular' },
  { id: 'mock', label: 'Mock' },
  { id: 'vazifalar', label: 'Vazifalar' },
  { id: 'reyting', label: 'Reyting' },
  { id: 'nazariya', label: 'Nazariya' },
  { id: 'videodarslar', label: 'Video' },
];

/** Bosh sahifadagi kartalardan ochiladigan sahifalar */
const PAGES: Tab[] = ['jonli', 'xatolar', 'tahlil', 'maxfiylik'];

/**
 * Kitobdagi QR-kod manzili.
 *  - path: https://sayt.uz/mavzu/kvadrat-tenglamalar (odatiy hosting)
 *  - hash: https://.../#kvadrat-tenglamalar (faqat bitta sahifa beradigan hosting)
 */
const HASH = import.meta.env.VITE_LINK_MODE === 'hash';
const SITE = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '');

/** Sayt papka ichida tursa (masalan ism.github.io/ms-math), ichki havolalar shu papkadan boshlanadi */
const base = import.meta.env.BASE_URL;
const ROOT = base.startsWith('/') ? base.replace(/\/$/, '') : '';

/** Saytning to‘liq manzili, oxirida / belgisisiz */
export const siteUrl = () => SITE || window.location.origin + ROOT;
const inner = (slug: string) => (HASH ? `#${slug}` : `/mavzu/${slug}`);
export const topicPath = (slug: string) => (HASH ? '' : ROOT) + inner(slug);
export const topicUrl = (slug: string) => siteUrl() + inner(slug);
export const tabPath = (tab: Tab) => (HASH ? `#${tab}` : ROOT + (tab === 'admin' ? '/admin' : `/#${tab}`));

/** Birinchi versiyadagi boblar manzili ham ochilaveradi */
const OLD: Record<string, string> = { 'sonlar-va-kasrlar': 'kasrlar-ustida-amallar', 'funksiyalar-va-grafiklar': 'kvadratik-funksiya', logarifmlar: 'logarifm', 'ildizlar-va-darajalar': 'kvadrat-ildiz' };
const tabs = new Set<string>([...TABS.map(t => t.id), ...PAGES, 'admin']);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** O‘quvchi bosganda guruhga qo‘shiladigan havola */
export const groupUrl = (code: string) => `${siteUrl()}/#guruh-${code.toLowerCase()}`;

export interface Route { tab: Tab; topic: string | null; code?: string }

export function parseLocation(pathname: string, hash: string): Route {
  let h = '';
  try { h = decodeURIComponent(hash.replace(/^#\/?/, '')).replace(/^mavzu\//, ''); } catch { /* buzilgan havola: bosh sahifa */ }
  if (tabs.has(h)) return { tab: h as Tab, topic: null };
  const g = h.match(/^guruh-([a-z0-9]{6})$/i);
  if (g) return { tab: 'vazifalar', topic: null, code: g[1]!.toUpperCase() };
  if (SLUG.test(h)) return { tab: 'mavzular', topic: OLD[h] ?? h };
  if (/\/admin\/?$/.test(pathname)) return { tab: 'admin', topic: null };
  const m = pathname.match(/\/mavzu\/([\w-]+)\/?$/);
  return m && SLUG.test(m[1]!) ? { tab: 'mavzular', topic: OLD[m[1]!] ?? m[1]! } : { tab: 'bosh', topic: null };
}
