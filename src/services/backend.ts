import { createLocal } from './local';
import { createSupabase } from './supabase';
import type { Backend } from './core';

export * from './core';

/** Ikkita muhit o‘zgaruvchisi berilsa Supabase, aks holda hammasi shu qurilmada. Keraksiz tomoni yig‘ishda tushib qoladi. */
export const backend: Backend = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY ? createSupabase() : createLocal();
