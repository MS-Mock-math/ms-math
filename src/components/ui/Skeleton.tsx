import { GlassCard } from './GlassCard';

export const Bone = ({ className = '' }: { className?: string }) => <div aria-hidden className={`animate-pulse rounded-xl bg-white/10 ${className}`} />;

export function TopicSkeletons({ n = 6 }: { n?: number }) {
  return (
    <div role="status" aria-label="Yuklanmoqda" className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: n }, (_, i) => (
        <GlassCard key={i} className="p-5 sm:p-6"><Bone className="h-7 w-24 rounded-full" /><Bone className="my-6 h-7 w-40" /><Bone className="h-6 w-3/4" /><Bone className="mt-3 h-4 w-full" /><Bone className="mt-6 h-11 w-full rounded-2xl" /></GlassCard>
      ))}
    </div>
  );
}

export const RowSkeletons = ({ n = 8, h = 'h-14' }: { n?: number; h?: string }) => (
  <div role="status" aria-label="Yuklanmoqda" className="space-y-2 p-2">{Array.from({ length: n }, (_, i) => <Bone key={i} className={`${h} rounded-2xl`} />)}</div>
);
