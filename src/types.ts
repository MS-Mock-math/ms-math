export type Subject = 'Algebra' | 'Geometriya';
export type Level = 1 | 2 | 3;
/** 0 = aralash */
export type LevelChoice = 0 | Level;
export type Role = 'student' | 'admin';

/** Chizma tavsifi (jsonb). Turlari MathFigure da chiziladi. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Figure = { kind: string; [k: string]: any };

export interface Topic {
  id: string;
  /** kitobdagi QR-kod manzili: /mavzu/<slug> */
  slug: string;
  no: number;
  title: string;
  subject: Subject;
  section: string | null;
  description: string;
  formula: string;
  published: boolean;
  count: number;
  /** oson, o‘rta, qiyin savollar soni */
  levels: [number, number, number];
}
export type TopicInput = Pick<Topic, 'slug' | 'no' | 'title' | 'subject' | 'section' | 'description' | 'formula' | 'published'>;

/** Savol. Matnda $...$ orasi KaTeX formula. */
export interface Question {
  id: string;
  topicId: string;
  level: Level;
  q: string;
  options: string[];
  correct: number;
  /** yechim qadamlari, har biri yangi qatorda */
  explanation: string;
  fig?: Figure | null;
  source?: string | null;
}
export type QuestionInput = Omit<Question, 'id'>;

/** Testdagi savol. Javob belgilanmaguncha correct = -1, yechim esa test tugaganda keladi. */
export interface QuizQuestion extends Question {
  /** aralashgan variantlarning bazadagi raqami */
  order: number[];
  /** bu savol uchun XP oldin olingan */
  done: boolean;
  /** tanlangan variant; null – javob berilmagan */
  picked: number | null;
}

export interface QuizConfig {
  topicId: string;
  count: 5 | 10 | 15 | 20;
  level: LevelChoice;
  timed: boolean;
  /** o‘qituvchi bergan vazifa */
  taskId?: string;
}

export interface QuizSession {
  id: string;
  config: QuizConfig;
  title: string;
  questions: QuizQuestion[];
  index: number;
  startedAt: number;
  /** null – erkin rejim */
  endsAt: number | null;
}

export interface QuizResult {
  id: string;
  topicId: string;
  total: number;
  correct: number;
  xp: number;
  seconds: number;
  at: number;
  /** to‘g‘ri yechilgan savollar */
  solved: string[];
  /** false – erkin rejim: XP berilmaydi */
  timed?: boolean;
}

export interface Stats { xp: number; tests: number; accuracy: number; streak: number }

export interface Profile {
  id: string;
  name: string;
  email: string;
  age: number | null;
  role: Role;
  stats: Stats | null;
}

export interface LeaderRow { id: string; name: string; xp: number; accuracy: number; tests: number; rank: number; me?: boolean }

export interface Student { id: string; name: string; age: number | null; role: Role; xp: number; tests: number; accuracy: number; lastActive: string | null }
export type StudentSort = 'name' | 'age' | 'xp' | 'tests' | 'accuracy' | 'lastActive';

export type Tab = 'bosh' | 'mavzular' | 'mock' | 'reyting' | 'videodarslar' | 'nazariya' | 'admin' | 'jonli' | 'vazifalar' | 'xatolar' | 'tahlil' | 'maxfiylik';
