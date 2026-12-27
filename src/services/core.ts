import type { CareBackend } from './care';
import type { MockBackend } from './mock';
import type { StudyBackend } from './study';
import type { LeaderRow, LevelChoice, Profile, Question, QuestionInput, QuizConfig, QuizQuestion, QuizResult, QuizSession, Student, StudentSort, Topic, TopicInput } from '@/types';

export interface QuestionFilter { topicId?: string; level?: LevelChoice; search?: string; page: number }
export interface StudentFilter { search?: string; sort: StudentSort; desc: boolean; page: number }
export interface Page<T> { rows: T[]; total: number }
export const PAGE = 20;

export interface AdminBackend {
  saveTopic(t: TopicInput, id?: string): Promise<void>;
  deleteTopic(id: string): Promise<void>;
  questions(f: QuestionFilter): Promise<Page<Question>>;
  saveQuestion(q: QuestionInput, id?: string): Promise<void>;
  deleteQuestion(id: string): Promise<void>;
  /** qo‘shilgan savollar soni qaytadi */
  importQuestions(qs: QuestionInput[], onProgress: (done: number) => void): Promise<number>;
  students(f: StudentFilter): Promise<Page<Student>>;
}

export interface Backend {
  /** true – Supabase; false – hammasi shu qurilmada */
  live: boolean;
  /** joriy foydalanuvchi va keyingi o‘zgarishlar; recovery – parolni tiklash havolasidan kirgan */
  watch(cb: (p: Profile | null, event: 'init' | 'in' | 'out' | 'recovery') => void): () => void;
  signUp(v: { email: string; password: string; name: string; age: number }): Promise<'in' | 'confirm'>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  updateProfile(v: { name: string; age: number }): Promise<void>;
  profile(): Promise<Profile | null>;
  topics(): Promise<Topic[]>;
  /** Test serverda boshlanadi va tekshiriladi: javob belgilanmaguncha to‘g‘risi brauzerga kelmaydi */
  quiz: {
    start(t: Topic, c: QuizConfig, solved: ReadonlySet<string>): Promise<QuizSession>;
    /** i-savolga javob: yangilangan savol qaytadi */
    answer(s: QuizSession, i: number, picked: number): Promise<QuizQuestion>;
    finish(s: QuizSession): Promise<{ session: QuizSession; result: QuizResult }>;
  };
  results(): Promise<QuizResult[]>;
  /** mehmon paytidagi testlarni hisobga ko‘chiradi, nechtasi ko‘chgani qaytadi */
  claim(ids: string[]): Promise<number>;
  leaderboard(): Promise<LeaderRow[]>;
  /** Milliy sertifikat mock imtihoni; mahalliy rejimda yo‘q, chunki kalitlar faqat serverda turadi */
  mock: MockBackend | null;
  /** daftar, guruhlar, jonli mock: faqat serverda */
  study: StudyBackend | null;
  /** xato xabari, hisobni o‘chirish, zaxira nusxa: faqat serverda */
  care: CareBackend | null;
  admin: AdminBackend;
  /** mahalliy rejimda admin panelni sinab ko‘rish */
  tryAdmin?(on: boolean): Promise<void>;
}

/** Foydalanuvchiga ko‘rsatiladigan xato */
export class AppError extends Error {}
export const message = (e: unknown) => (e instanceof AppError ? e.message : 'Xatolik yuz berdi. Internetni tekshirib, qayta urining.');
