-- MS Math, 2-bosqich: jadvallar, huquqlar (RLS), ball hisobi.
-- Supabase > SQL Editor ga shu faylni to‘liq qo‘yib, Run bosing. Keyin 0002_topics.sql.

-- ───────────── Jadvallar ─────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  age integer check (age between 5 and 100),
  role text not null default 'student' check (role in ('student', 'admin')),
  total_xp integer not null default 0,
  tests_completed integer not null default 0,
  avg_accuracy numeric not null default 0,
  streak_days integer not null default 0,
  last_active_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),   -- kitobdagi QR-kod shu manzilni ochadi
  chapter_number integer not null default 1,
  title text not null check (btrim(title) <> ''),
  subject text not null default 'Algebra' check (subject in ('Algebra', 'Geometriya')),
  description text,
  is_published boolean not null default true,
  section text,                                                         -- kitob bo‘limi, masalan «V. Tenglamalar»
  formula_latex text,                                                   -- kartadagi bezak formula
  created_at timestamptz not null default now()
);
create index topics_order on public.topics (subject, chapter_number);

-- 4 ta bo‘sh bo‘lmagan, takrorlanmaydigan variant
create function public.valid_options(o jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(o) = 'array' and jsonb_array_length(o) = 4 then
    (select bool_and(jsonb_typeof(x) = 'string' and btrim(x #>> '{}') <> '') and count(distinct btrim(x #>> '{}')) = 4 from jsonb_array_elements(o) x)
  else false end
$$;

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  difficulty text not null check (difficulty in ('Oson', 'O‘rta', 'Qiyin')),
  question_latex text not null check (btrim(question_latex) <> ''),
  options jsonb not null check (public.valid_options(options)),
  correct_index integer not null check (correct_index between 0 and 3),
  explanation_latex text,
  figure jsonb,                                                         -- kitobdagi chizma (grafik, jadval, diagramma)
  source text,                                                          -- masalan «MS, 28.11.2026»
  created_at timestamptz not null default now()
);
create index questions_topic on public.questions (topic_id, difficulty);
create index questions_recent on public.questions (created_at desc, id);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  score integer not null default 0,
  total_questions integer not null check (total_questions between 1 and 20),
  earned_xp integer not null default 0,
  time_spent_sec integer not null check (time_spent_sec between 1 and 86400),
  correct_ids uuid[] not null default '{}',                             -- to‘g‘ri yechilgan savollar; ball shundan hisoblanadi
  client_id text not null default gen_random_uuid()::text,              -- bir test ikki marta yozilmasligi uchun
  created_at timestamptz not null default now(),
  unique (user_id, client_id),
  check (score between 0 and total_questions)
);
create index attempts_user on public.quiz_attempts (user_id, created_at desc);
create index attempts_topic on public.quiz_attempts (topic_id);

-- ───────────── Yordamchi funksiyalar ─────────────
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Ro‘yxatdan o‘tganda profil o‘zi yaratiladi. Rol hech qachon foydalanuvchi yuborgan ma’lumotdan olinmaydi.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  n text := left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
  a text := coalesce(new.raw_user_meta_data ->> 'age', '');
begin
  insert into public.profiles (id, full_name, age)
  values (new.id, case when char_length(n) >= 2 then n else 'O‘quvchi' end,
          case when a ~ '^\d{1,3}$' and a::int between 5 and 100 then a::int end)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Ketma-ket kunlar (Toshkent vaqti), oxirgi faol kundan orqaga
create function public.streak_of(u uuid) returns integer language sql stable security definer set search_path = '' as $$
  with d as (select distinct (created_at at time zone 'Asia/Tashkent')::date as day from public.quiz_attempts where user_id = u),
       g as (select day, day + (row_number() over (order by day desc))::int as grp from d)
  select count(*)::int from g where grp = (select grp from g order by day desc limit 1)
$$;

-- Ball brauzerdan olinmaydi: to‘g‘ri javoblar ro‘yxatidan shu yerda hisoblanadi
create function public.score_attempt() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(array_agg(q.id), '{}'), count(*), coalesce(sum(case q.difficulty when 'Oson' then 5 when 'O‘rta' then 10 else 15 end), 0)
    into new.correct_ids, new.score, new.earned_xp
    from public.questions q where q.topic_id = new.topic_id and q.id = any (new.correct_ids);
  -- mehmon paytidagi natija ko‘chirilganda o‘z sanasi saqlanadi, lekin kelajak yoki juda eski sana qabul qilinmaydi
  new.created_at := greatest(least(coalesce(new.created_at, now()), now()), now() - interval '60 days');
  return new;
end $$;
create trigger attempt_score before insert on public.quiz_attempts for each row execute function public.score_attempt();

create function public.apply_attempt() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles p set
    total_xp = p.total_xp + new.earned_xp,
    tests_completed = p.tests_completed + 1,
    avg_accuracy = (select round(100.0 * sum(score) / sum(total_questions), 1) from public.quiz_attempts where user_id = new.user_id),
    streak_days = public.streak_of(new.user_id),
    last_active_at = greatest(coalesce(p.last_active_at, new.created_at), new.created_at)
  where p.id = new.user_id;
  return null;
end $$;
create trigger attempt_apply after insert on public.quiz_attempts for each row execute function public.apply_attempt();

-- Tasodifiy savollar: avval hali yechilmaganlari. Daraja berilmasa, uchala daraja teng ulushda, osondan qiyinga.
create function public.pick_questions(p_topic uuid, p_count integer, p_difficulty text default null, p_solved uuid[] default '{}')
returns setof public.questions language sql volatile security invoker set search_path = '' as $$
  with pool as (
    select q.id, array_position(array['Oson', 'O‘rta', 'Qiyin'], q.difficulty) as lv, q.id = any (p_solved) as done, random() as r
    from public.questions q where q.topic_id = p_topic and (p_difficulty is null or q.difficulty = p_difficulty)
  ), ranked as (
    select *, row_number() over (partition by lv order by done, r)
      <= p_count / 3 + case when lv = 2 and p_count % 3 > 0 then 1 when lv = 1 and p_count % 3 > 1 then 1 else 0 end as fair
    from pool
  ), chosen as (
    select id, lv from ranked order by (p_difficulty is null and fair) desc, done, r limit least(greatest(p_count, 1), 20)
  )
  select q.* from chosen c join public.questions q on q.id = c.id order by c.lv, random()
$$;

-- ───────────── Ko‘rinishlar ─────────────
create view public.topics_with_counts with (security_invoker = true) as
  select t.*, coalesce(c.easy, 0)::int as easy, coalesce(c.medium, 0)::int as medium, coalesce(c.hard, 0)::int as hard, coalesce(c.total, 0)::int as question_count
  from public.topics t left join (
    select topic_id, count(*) as total, count(*) filter (where difficulty = 'Oson') as easy, count(*) filter (where difficulty = 'O‘rta') as medium, count(*) filter (where difficulty = 'Qiyin') as hard
    from public.questions group by topic_id
  ) c on c.topic_id = t.id;

-- Reyting: faqat ochiq ustunlar. Yosh va rol bu yerda yo‘q, chunki o‘quvchilarning ko‘pi voyaga yetmagan.
-- Egasi nomidan ishlaydi (security_invoker = false), shuning uchun profiles jadvalining o‘zi yopiq qoladi.
create view public.leaderboard with (security_invoker = false) as
  select id, full_name, total_xp, tests_completed, avg_accuracy,
         case when (last_active_at at time zone 'Asia/Tashkent')::date >= (now() at time zone 'Asia/Tashkent')::date - 1 then streak_days else 0 end as streak_days,
         row_number() over (order by total_xp desc, avg_accuracy desc, created_at) as rank
  from public.profiles where role = 'student';

-- ───────────── Huquqlar ─────────────
alter table public.profiles enable row level security;
alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;

revoke all on public.profiles, public.topics, public.questions, public.quiz_attempts, public.topics_with_counts, public.leaderboard from anon, authenticated;
grant select on public.topics, public.questions, public.topics_with_counts, public.leaderboard to anon, authenticated;
grant insert, update, delete on public.topics, public.questions to authenticated;      -- RLS faqat adminga ruxsat beradi
grant select on public.profiles, public.quiz_attempts to authenticated;
grant update (full_name, age) on public.profiles to authenticated;                      -- ball va rolni o‘zgartirib bo‘lmaydi
grant insert (user_id, topic_id, total_questions, time_spent_sec, correct_ids, client_id, created_at) on public.quiz_attempts to authenticated;

create policy "profil: o‘ziniki yoki admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profil: o‘zinikini tahrirlaydi" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "mavzu: e’lon qilingani hammaga" on public.topics for select to anon, authenticated using (is_published or (select public.is_admin()));
create policy "mavzu: admin qo‘shadi" on public.topics for insert to authenticated with check ((select public.is_admin()));
create policy "mavzu: admin tahrirlaydi" on public.topics for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "mavzu: admin o‘chiradi" on public.topics for delete to authenticated using ((select public.is_admin()));

create policy "savol: hammaga" on public.questions for select to anon, authenticated using ((select public.is_admin()) or exists (select 1 from public.topics t where t.id = topic_id and t.is_published));
create policy "savol: admin qo‘shadi" on public.questions for insert to authenticated with check ((select public.is_admin()));
create policy "savol: admin tahrirlaydi" on public.questions for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "savol: admin o‘chiradi" on public.questions for delete to authenticated using ((select public.is_admin()));

create policy "natija: o‘ziniki yoki admin" on public.quiz_attempts for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "natija: o‘zinikini qo‘shadi" on public.quiz_attempts for insert to authenticated with check (user_id = (select auth.uid()));

revoke execute on function public.handle_new_user(), public.score_attempt(), public.apply_attempt(), public.streak_of(uuid) from public, anon, authenticated;
grant execute on function public.is_admin(), public.pick_questions(uuid, integer, text, uuid[]) to anon, authenticated;

-- ───────────── Birinchi admin ─────────────
-- Saytda oddiy o‘quvchi bo‘lib ro‘yxatdan o‘ting, keyin shu buyruqni o‘z emailingiz bilan alohida ishga tushiring:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'sizning@email.uz');
