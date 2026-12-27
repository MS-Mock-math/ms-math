/** Dars tayyor bo‘lgach, video maydonini to‘ldiring: karta o‘zi pleyerga aylanadi. */
export interface VideoLesson {
  id: string;
  slug: string;
  title: string;
  topic: string;
  formula: string;
  video?: { provider: 'youtube' | 'vimeo'; id: string; minutes: number };
}

export const VIDEOS: VideoLesson[] = [
  { id: 'v1', slug: 'kasrlar-ustida-amallar', topic: 'Kasrlar', title: 'Kasrlarni qo‘shish: nega umumiy maxraj kerak?', formula: '\\frac12+\\frac13=\\frac56' },
  { id: 'v2', slug: 'kvadrat-tenglamalar', topic: 'Kvadrat tenglama', title: 'Diskriminant qayerdan keladi', formula: 'D=b^2-4ac' },
  { id: 'v3', slug: 'kvadratik-funksiya', topic: 'Parabola', title: 'Grafikni bir qarashda o‘qish', formula: 'y=x^2-4x+3' },
  { id: 'v4', slug: 'uchburchaklar-va-pifagor', topic: 'Pifagor teoremasi', title: 'Pifagor teoremasining rasmli isboti', formula: 'c^2=a^2+b^2' },
  { id: 'v5', slug: 'logarifm', topic: 'Logarifm', title: 'Logarifm: qaysi darajaga ko‘taramiz?', formula: '\\log_2 8=3' },
  { id: 'v6', slug: 'aylana-va-doira', topic: 'Aylana', title: 'Ichki chizilgan burchak siri', formula: '\\beta=\\frac{\\alpha}{2}' },
];

export const embedUrl = (v: NonNullable<VideoLesson['video']>) =>
  v.provider === 'youtube' ? `https://www.youtube-nocookie.com/embed/${v.id}` : `https://player.vimeo.com/video/${v.id}`;
