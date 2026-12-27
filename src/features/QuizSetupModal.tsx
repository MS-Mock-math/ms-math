import { useState } from 'react';
import { Play } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { duration, LEVEL_NAME, quizSeconds, XP } from '@/lib/quiz';
import type { Level, LevelChoice, QuizConfig, Topic } from '@/types';

interface Props {
  topic: Topic | null;
  onClose: () => void;
  /** savollar yuklanmasa, xato qaytaradi */
  onStart: (c: QuizConfig) => Promise<void>;
}

export function QuizSetupModal({ topic, onClose, onStart }: Props) {
  return (
    <Modal open={!!topic} onClose={onClose} title={topic?.title ?? ''} subtitle={topic ? `${topic.no}-mavzu, ${topic.count} ta savol` : ''}>
      {topic && <Body key={topic.id} topic={topic} onStart={onStart} />}
    </Modal>
  );
}

function Body({ topic, onStart }: { topic: Topic; onStart: Props['onStart'] }) {
  const [count, setCount] = useState<QuizConfig['count']>(10);
  const [level, setLevel] = useState<LevelChoice>(0);
  const [timed, setTimed] = useState(true);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  const have = level ? topic.levels[level - 1]! : topic.count;
  const start = async () => {
    setState('loading');
    try {
      await onStart({ topicId: topic.id, count, level, timed });
    } catch {
      setState('error');
    }
  };
  return (
    <div className="space-y-5">
      <Segmented label="Savollar soni" value={count} onChange={setCount} options={([5, 10, 15, 20] as const).map(v => ({ value: v, label: String(v) }))} />
      <Segmented<LevelChoice> label="Qiyinlik darajasi" value={level} onChange={setLevel} options={([0, 1, 2, 3] as const).map(v => ({ value: v, label: LEVEL_NAME[v], disabled: v > 0 && !topic.levels[v - 1] }))} hint={!timed ? (level ? undefined : 'Osondan qiyinga') : level ? `To‘g‘ri javobga ${XP[level as Level]} XP, har savol uchun bir marta` : 'Osondan qiyinga. To‘g‘ri javobga 5–15 XP, har savol uchun bir marta'} />
      <Segmented label="Taymer" value={timed ? 1 : 0} onChange={v => setTimed(v === 1)} options={[{ value: 1, label: 'Yoqilgan' }, { value: 0, label: 'Erkin rejim' }]} hint={timed ? `Butun testga ${duration(quizSeconds(Math.min(count, have), level))}` : 'Vaqt chegarasi yo‘q, XP berilmaydi. Natija xatolar daftari va kunlik seriyaga hisoblanadi.'} />
      <button type="button" className="btn-cta h-[52px] w-full text-base" onClick={start} disabled={state === 'loading' || !have}><Play size={17} fill="currentColor" />{state === 'loading' ? 'Yuklanmoqda' : 'Testni boshlash'}</button>
      {!have ? <p className="text-sm text-dim">Bu mavzuga hali savol qo‘shilmagan.</p> : have < count && <p className="text-sm text-dim">Bu darajada {have} ta savol bor, test shuncha savoldan tuziladi.</p>}
      {state === 'error' && <p role="alert" className="text-sm text-rose-300">Savollar yuklanmadi. Internet aloqasini tekshirib, qayta bosing.</p>}
    </div>
  );
}
