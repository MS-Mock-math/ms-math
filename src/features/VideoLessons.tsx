import { Play } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { Formula } from '@/components/ui/MathText';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { embedUrl, VIDEOS } from '@/data/videos';
import { useApp } from '@/store/AppStore';
import { TELEGRAM_URL } from '@/lib/links';

export function VideoLessons() {
  const { topicBySlug } = useApp();
  return (
    <section>
      <SectionTitle title="Videodarslar">Darslar tayyorlanmoqda. Yangi dars chiqqanda <a className="font-semibold text-cyan-300 underline underline-offset-4" href={TELEGRAM_URL} target="_blank" rel="noreferrer">Telegram kanalda</a> xabar beramiz.</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {VIDEOS.map(v => (
          <GlassCard key={v.id} lift className="flex flex-col overflow-hidden p-2.5">
            <div className="relative aspect-video overflow-hidden rounded-[18px] bg-black/35">
              {v.video ? (
                <iframe className="size-full" src={embedUrl(v.video)} title={v.title} loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen />
              ) : (
                <>
                  <div className="grid size-full place-items-center bg-gradient-to-br from-indigo-500/20 to-cyan-500/10 px-4 text-2xl text-ink"><Formula tex={v.formula} /></div>
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-amber-300 px-2.5 py-1 text-xs font-bold text-amber-950">Tez kunda</span>
                  <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-lg bg-black/60 px-2 py-1 text-xs font-semibold tabular-nums text-ink"><Play size={11} fill="currentColor" aria-hidden />--:--</span>
                </>
              )}
            </div>
            <div className="p-3 pb-2.5">
              <p className="text-sm text-dim">{topicBySlug(v.slug) && `${topicBySlug(v.slug)!.no}-mavzu, `}{v.topic}{v.video && `, ${v.video.minutes} daqiqa`}</p>
              <h2 className="mt-1 text-[17px] font-bold leading-snug">{v.title}</h2>
            </div>
          </GlassCard>
        ))}
      </div>
    </section>
  );
}
