-- MS Math, 3-bosqich: zaif mavzular, xatolar daftari, guruhlar va vazifalar, jonli mock (Rash modeli). 0003 dan keyin.
-- Yangi funksiyalardagi «MS…» kodli xatolar matni o‘quvchiga shundayligicha ko‘rsatiladi.

-- ═════════════ 1. Mock savoli -> kitob mavzusi ═════════════
alter table public.mock_blocks add column topic_slug text;

-- Faylda mavzu berilmasa, topshiriq raqamiga qarab eng yaqin mavzu yoziladi
create function public.mock_default_slug() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.topic_slug is null then
    new.topic_slug := (array['bolinish-belgilari','kasrlar-ustida-amallar','harakat-masalalari','foizlar','ratsional-daraja','kvadrat-ildiz','ildizli-ifodalar','arifmetik-progressiya','geometrik-progressiya','qisqa-kopaytirish-kvadratlar','algebraik-kasrlar-ustida-amallar','trigonometrik-ayniyatlar','ikkilangan-burchak','korsatkichli-tenglamalar','ratsional-tengsizliklar','irratsional-tenglamalar','logarifmik-tenglamalar','modulli-tenglamalar','yuqori-darajali-sistemalar','funksiya-xossalari','grafik-almashtirishlar','murakkab-funksiya-hosilasi','aniq-integral','aylana-va-doira','uchburchaklar-va-pifagor','aylana-va-doira',null,null,null,null,'toplamlar','kombinatorika',null,null,null,'yuqori-darajali-tenglamalar','trigonometrik-tenglamalar','funksiya-tushunchasi','ekstremumlar','yuza-va-integral','uchburchaklar-va-pifagor',null,null,null,null])[new.slot];
  end if;
  return new;
end $$;
create trigger mock_block_slug before insert on public.mock_blocks for each row execute function public.mock_default_slug();

-- Ishlab turgan 40 variant uchun aniq xarita. Raqam: algebra kitobidagi mavzu; 201, 202 – geometriya; 0 – kitobda hali yo‘q.
with m (title, nos) as (values
  ('4-dekabr 2022', '1 9 68 15 17 27 30 64 65 22 26 81 84 71 35 42 77 50 51 55 56 91 95 202 201 202 0 0 0 0 97 99 0 44 87 53 90 96 201 0 0 0 0'),
  ('19-fevral 2023', '1 9 68 16 17 27 28 64 65 22 26 83 82 72 49 51 77 41 37 55 32 91 95 202 201 202 0 0 0 0 97 98 0 39 87 60 92 96 201 0 0 0 93'),
  ('24-dekabr 2023', '4 9 69 16 18 29 28 64 65 22 26 85 83 71 35 51 76 50 71 55 55 91 94 202 201 202 0 0 0 0 97 98 0 41 87 56 93 96 201 0 0 0 93'),
  ('28-aprel 2024', '6 18 69 16 18 29 30 63 65 31 25 82 87 72 49 42 76 50 42 53 58 90 95 202 201 202 0 0 0 0 97 99 0 40 88 53 90 95 201 0 0 0 92'),
  ('12-oktabr 2024, 1-variant', '5 7 68 15 31 27 30 64 66 22 26 80 84 71 48 42 76 50 36 55 54 90 94 202 201 202 0 0 0 0 97 98 0 41 87 54 92 94 201 0 0 0 0'),
  ('12-oktabr 2024, 2-variant', '5 11 67 15 17 27 30 63 65 22 26 82 87 72 49 50 76 50 36 55 54 93 94 202 201 202 0 0 0 0 97 98 0 44 87 58 92 95 201 0 0 0 93'),
  ('1-dekabr 2024, 1-variant', '6 11 67 15 17 27 29 63 66 23 25 78 83 71 48 42 76 41 51 54 54 91 94 202 201 202 0 0 0 0 97 99 0 40 87 58 93 96 201 0 0 0 93'),
  ('1-dekabr 2024, 2-variant', '4 9 67 15 17 27 30 63 65 73 26 81 87 72 49 42 76 41 51 54 57 91 96 202 201 202 0 0 0 0 97 99 0 36 87 56 90 96 201 0 0 0 92'),
  ('1-dekabr 2024, 3-variant', '4 9 58 16 17 27 29 63 65 22 26 78 80 72 35 51 76 41 51 56 57 91 96 202 201 202 0 0 0 0 97 99 0 44 87 60 92 95 201 0 0 0 96'),
  ('23-fevral 2025, 1-variant', '1 11 68 16 31 27 28 64 65 12 31 78 83 72 37 42 76 48 49 54 36 91 95 202 201 202 0 0 0 0 97 98 0 39 87 53 93 96 201 0 0 0 0'),
  ('23-fevral 2025, 2-variant', '1 9 68 69 18 27 30 64 65 22 26 83 87 72 48 48 77 40 36 54 58 91 95 202 201 202 0 0 0 0 97 98 0 40 87 53 93 96 201 0 0 0 15'),
  ('24-may 2025, 1-variant', '4 6 68 15 17 29 28 64 65 22 26 81 87 72 49 51 77 35 40 55 56 91 95 202 201 202 0 0 0 0 97 98 0 39 87 53 92 95 201 0 0 0 0'),
  ('24-may 2025, 2-variant', '1 9 67 15 17 27 28 63 65 28 26 85 83 71 35 42 77 50 49 53 57 91 94 202 201 202 0 0 0 0 97 99 0 76 87 53 92 96 201 0 0 0 93'),
  ('25-may 2025, 1-variant', '6 9 68 15 17 30 28 64 66 23 22 85 83 71 48 42 76 41 51 56 56 93 95 202 201 202 0 0 0 0 97 98 0 40 87 60 90 96 201 0 0 0 0'),
  ('25-may 2025, 2-variant', '4 9 67 15 31 27 30 64 65 22 26 85 87 72 49 42 76 42 51 53 53 93 95 202 201 202 0 0 0 0 97 98 0 71 87 54 91 95 201 0 0 0 0'),
  ('5-oktabr 2025, 1-variant', '2 9 35 16 31 29 29 64 65 30 26 83 87 72 39 51 77 39 49 58 54 92 95 202 201 202 0 0 0 0 97 98 0 42 87 53 93 96 201 0 0 0 96'),
  ('5-oktabr 2025, 2-variant', '2 11 35 16 17 30 29 64 65 23 22 87 86 71 49 51 76 48 42 53 54 92 95 202 201 202 0 0 0 0 97 98 0 76 87 57 93 96 201 0 0 0 93'),
  ('23-noyabr 2025, Namangan', '7 11 33 16 17 29 30 64 65 22 22 83 87 71 49 42 76 37 39 60 93 91 95 202 201 202 0 0 0 0 97 99 0 44 87 60 90 96 201 0 0 0 0'),
  ('27-dekabr 2025', '100 9 68 16 17 27 30 63 65 27 20 83 87 71 39 51 76 50 33 56 36 92 95 202 201 202 0 0 0 0 97 98 0 40 87 56 90 96 201 0 0 0 0'),
  ('28-dekabr 2025', '1 11 33 15 17 27 28 64 65 23 24 82 85 71 49 51 76 41 35 58 54 91 95 202 201 202 0 0 0 0 97 99 0 40 87 60 91 96 201 0 0 0 67'),
  ('29-dekabr 2025', '5 9 68 16 17 27 29 63 66 22 22 83 88 71 49 51 76 33 39 56 61 91 95 202 201 202 0 0 0 0 97 99 0 42 87 55 90 96 201 0 0 0 93'),
  ('30-dekabr 2025', '1 9 33 69 31 27 30 64 65 12 24 84 83 71 39 51 76 41 50 53 36 92 95 202 201 202 0 0 0 0 97 98 0 39 87 56 93 96 201 0 0 0 0'),
  ('28-fevral 2026, 1-variant', '1 9 67 15 18 27 30 64 65 22 26 80 82 71 37 51 76 50 41 53 60 91 95 202 201 202 0 0 0 0 97 99 0 40 87 56 90 96 201 0 0 0 0'),
  ('28-fevral 2026, 2-variant', '6 9 67 15 31 30 30 64 65 23 26 87 87 71 37 51 76 50 37 54 54 93 95 202 201 202 0 0 0 0 97 99 0 40 87 53 93 96 201 0 0 0 51'),
  ('1-mart 2026, 1-variant', '6 10 93 69 31 30 30 64 66 22 26 82 88 71 49 51 76 42 71 55 93 93 94 202 201 202 0 0 0 0 97 99 0 39 87 53 93 96 201 0 0 0 0'),
  ('1-mart 2026, 2-variant', '6 10 67 15 18 30 30 64 66 22 26 84 87 72 49 39 77 35 48 55 60 91 94 202 201 202 0 0 0 0 97 98 0 36 87 58 92 96 201 0 0 0 93'),
  ('2-mart 2026, 1-variant', '6 9 33 15 17 27 30 63 65 23 26 80 87 72 49 39 77 37 48 56 54 92 95 202 201 202 0 0 0 0 97 98 0 42 87 54 90 96 201 0 0 0 93'),
  ('2-mart 2026, 2-variant', '6 9 32 15 31 27 28 63 65 22 29 80 87 71 39 51 76 50 41 56 54 91 95 202 201 202 0 0 0 0 97 98 0 38 87 53 92 96 201 0 0 0 58'),
  ('7-mart 2026, 1-variant', '5 12 32 69 18 27 28 63 65 23 26 79 84 71 35 42 76 50 51 56 36 90 95 202 201 202 0 0 0 0 97 98 0 40 87 60 93 96 201 0 0 0 16'),
  ('7-mart 2026, 2-variant', '5 12 67 15 17 29 30 63 66 23 26 82 84 71 49 42 77 51 35 54 58 90 94 202 201 202 0 0 0 0 97 98 0 40 87 55 93 94 201 0 0 0 68'),
  ('2-oktabr 2026', '6 9 67 15 18 29 30 63 65 23 21 80 85 71 49 51 76 41 48 53 60 91 94 202 201 202 0 0 0 0 97 99 0 38 87 53 91 96 201 0 0 0 93'),
  ('3-oktabr 2026, 1-variant', '6 17 97 15 17 27 28 64 65 22 29 87 87 71 35 71 77 50 50 55 60 91 94 202 201 202 0 0 0 0 97 98 0 76 87 58 92 96 201 0 0 0 0'),
  ('3-oktabr 2026, 2-variant', '5 11 67 15 17 29 30 63 65 22 25 83 84 71 49 51 76 41 35 53 35 91 95 202 201 202 0 0 0 0 97 98 0 71 87 53 93 96 201 0 0 0 0'),
  ('4-oktabr 2026, 1-variant', '7 11 67 68 31 30 28 64 66 28 26 81 86 71 37 42 76 51 51 60 56 93 95 202 201 202 0 0 0 0 97 99 0 37 87 60 90 96 201 0 0 0 93'),
  ('4-oktabr 2026, 2-variant', '6 11 67 15 31 30 30 64 65 22 26 88 85 71 37 37 77 41 51 55 60 93 95 202 201 202 0 0 0 0 97 98 0 44 87 53 90 96 201 0 0 0 0'),
  ('28-noyabr 2026, 1-smena', '5 9 67 69 17 27 30 64 65 22 22 87 85 71 35 42 76 51 51 60 57 91 96 202 201 202 0 0 0 0 97 98 0 37 87 61 93 96 201 0 0 0 68'),
  ('28-noyabr 2026, 2-smena', '3 9 93 69 17 29 30 64 65 26 22 87 83 71 48 42 76 50 40 60 39 92 95 202 201 202 0 0 0 0 97 98 0 40 87 56 93 96 201 0 0 0 93'),
  ('29-noyabr 2026, 1-smena', '9 9 68 69 17 29 30 64 65 23 23 87 83 71 37 42 76 50 50 60 60 89 95 202 201 202 0 0 0 0 97 98 0 39 87 60 92 96 201 0 0 0 93'),
  ('29-noyabr 2026, 2-smena', '6 66 32 16 17 27 29 64 65 22 74 81 84 72 35 42 76 50 51 56 54 90 94 202 201 202 0 0 0 0 97 98 0 39 87 56 92 96 201 0 0 0 93'),
  ('30-noyabr 2026, 1-smena', '6 9 15 16 17 29 28 64 65 22 28 79 84 71 35 49 76 41 49 53 55 91 94 202 201 202 0 0 0 0 97 99 0 38 87 54 92 96 201 0 0 0 93')
), x as (
  select v.id, n.no, (array_agg(b.slot order by b.slot))[n.i] as slot
  from m join public.mock_variants v on v.title = m.title
  cross join lateral unnest(string_to_array(m.nos, ' ')::int[]) with ordinality n(no, i)
  join public.mock_blocks b on b.variant_id = v.id
  group by v.id, n.no, n.i
)
update public.mock_blocks b set topic_slug = t.slug
from x left join public.topics t on t.chapter_number = x.no % 200 and t.subject = case when x.no > 200 then 'Geometriya' else 'Algebra' end and x.no > 0
where b.variant_id = x.id and b.slot = x.slot;

-- Javob katakchasi (34, 36b) -> topshiriq raqami (33, 36)
create function public.mock_slot_of(p text) returns integer language sql immutable set search_path = '' as $$
  select case when s in (34, 35) then 33 else s end from (select substring(p from '^\d+')::int as s) t
$$;

alter table public.mock_attempts drop constraint mock_attempts_kind_check;
alter table public.mock_attempts add constraint mock_attempts_kind_check check (kind in ('variant', 'mixed', 'topic', 'live'));

-- Oxirgi 20 ta mock bo‘yicha har mavzudagi natija. Bo‘sh qoldirilgan savol ham yo‘qotilgan ball.
create function public.weak_topics() returns table (slug text, name text, total integer, correct integer, last_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with a as (
    select id, blocks, answers, created_at from public.mock_attempts where user_id = auth.uid() order by created_at desc limit 20
  ), i as (
    select a.created_at, split_part(e.key, ':', 1)::int as v, public.mock_slot_of(split_part(e.key, ':', 2)) as s, (e.value ->> 'ok')::boolean as ok
    from a cross join lateral jsonb_each(public.mock_grade(a.blocks, a.answers) -> 'items') e where not (e.value ->> 'void')::boolean
  )
  select b.topic_slug, case when b.topic_slug is null then b.topic end, count(*)::int, count(*) filter (where i.ok)::int, max(i.created_at)
  from i join public.mock_blocks b on b.variant_id = i.v and b.slot = i.s group by 1, 2
$$;

-- ═════════════ 2. Xatolar daftari ═════════════
create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid references public.questions (id) on delete cascade,
  variant_id integer,
  slot integer,
  topic_slug text,
  step smallint not null default 0 check (step between 0 and 3),        -- ketma-ket to‘g‘ri takrorlar soni
  due_on date not null,
  wrong integer not null default 1,
  learned_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (variant_id, slot) references public.mock_blocks (variant_id, slot) on delete cascade,
  check ((question_id is null) = (slot is not null) and (slot is null) = (variant_id is null)),
  unique (user_id, question_id),
  unique (user_id, variant_id, slot)
);
create index mistakes_due on public.mistakes (user_id, due_on) where learned_at is null;
create index mistakes_question on public.mistakes (question_id);
create index mistakes_block on public.mistakes (variant_id, slot);

create function public.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Tashkent')::date $$;

-- Xato 2 kundan keyin qayta so‘raladi. To‘g‘ri yechilsa 5, keyin 14 kundan so‘ng; uchinchi to‘g‘ri javobda daftardan chiqadi.
create function public.mistakes_book(p_user uuid, p_ids uuid[]) returns void language sql volatile security definer set search_path = '' as $$
  insert into public.mistakes (user_id, question_id, topic_slug, due_on)
  select p_user, q.id, t.slug, public.today() + 2 from public.questions q join public.topics t on t.id = q.topic_id where q.id = any (p_ids)
  on conflict (user_id, question_id) do update set step = 0, due_on = excluded.due_on, wrong = public.mistakes.wrong + 1, learned_at = null
$$;
create function public.mistakes_mock(p_user uuid, p_items jsonb, p_answers jsonb) returns void language sql volatile security definer set search_path = '' as $$
  insert into public.mistakes (user_id, variant_id, slot, topic_slug, due_on)
  select p_user, b.variant_id, b.slot, b.topic_slug, public.today() + 2
  from (select distinct split_part(e.key, ':', 1)::int as v, public.mock_slot_of(split_part(e.key, ':', 2)) as s
        from jsonb_each(p_items) e where p_answers ? e.key and not (e.value ->> 'ok')::boolean and not (e.value ->> 'void')::boolean) x
  join public.mock_blocks b on b.variant_id = x.v and b.slot = x.s
  on conflict (user_id, variant_id, slot) do update set step = 0, due_on = excluded.due_on, wrong = public.mistakes.wrong + 1, learned_at = null
$$;

-- ═════════════ 3. Guruhlar va vazifalar ═════════════
create function public.new_code() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 6)
$$;
create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  code text not null unique default public.new_code(),
  created_at timestamptz not null default now()
);
create table public.group_members (
  group_id uuid not null references public.study_groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user on public.group_members (user_id);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups (id) on delete cascade,
  kind text not null check (kind in ('quiz', 'mock')),
  topic_id uuid references public.topics (id) on delete cascade,
  difficulty text check (difficulty in ('Oson', 'O‘rta', 'Qiyin')),
  count integer check (count in (5, 10, 15, 20)),
  variant_id integer references public.mock_variants (id) on delete cascade,
  timed boolean not null default true,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (case kind when 'quiz' then topic_id is not null and count is not null and variant_id is null else variant_id is not null and topic_id is null end)
);
create index tasks_group on public.tasks (group_id, due_at);
create index tasks_topic on public.tasks (topic_id);
create index tasks_variant on public.tasks (variant_id);
create table public.task_results (
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  score integer not null,
  total integer not null,
  attempts integer not null default 1,
  done_at timestamptz not null default now(),                           -- birinchi topshirgan payti, server vaqti
  primary key (task_id, user_id)
);
create index task_results_user on public.task_results (user_id);

-- Eng yaxshi natija va birinchi topshirilgan vaqt saqlanadi. Vazifaga mos kelmagan ish e’tiborsiz qoldiriladi.
create function public.task_done(p_task uuid, p_user uuid, p_topic uuid, p_variant integer, p_score integer, p_total integer) returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.task_results (task_id, user_id, score, total)
  select t.id, p_user, p_score, p_total
  from public.tasks t join public.group_members m on m.group_id = t.group_id and m.user_id = p_user
  where t.id = p_task and (case t.kind
    when 'quiz' then t.topic_id = p_topic and p_total >= least(t.count, (select count(*) from public.questions q where q.topic_id = t.topic_id and (t.difficulty is null or q.difficulty = t.difficulty)))
    else t.variant_id = p_variant end)
  on conflict (task_id, user_id) do update set attempts = public.task_results.attempts + 1,
    score = case when excluded.score * public.task_results.total > public.task_results.score * excluded.total then excluded.score else public.task_results.score end,
    total = case when excluded.score * public.task_results.total > public.task_results.score * excluded.total then excluded.total else public.task_results.total end
$$;

create function public.group_join(p_code text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare g public.study_groups;
begin
  if auth.uid() is null then raise exception 'Avval hisobingizga kiring.' using errcode = 'MS401'; end if;
  select * into g from public.study_groups where code = upper(btrim(p_code));
  if g.id is null then raise exception 'Bunday kodli guruh topilmadi. Kodni tekshiring.' using errcode = 'MS404'; end if;
  insert into public.group_members (group_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return g.name;
end $$;

-- Kitob testlari: xato savollar va vazifa
alter table public.quiz_attempts add column wrong_ids uuid[] not null default '{}', add column task_id uuid references public.tasks (id) on delete set null;
create index attempts_task on public.quiz_attempts (task_id) where task_id is not null;
grant insert (wrong_ids, task_id) on public.quiz_attempts to authenticated;
create function public.after_attempt() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if cardinality(new.wrong_ids) between 1 and 20 then
    perform public.mistakes_book(new.user_id, (select array_agg(q.id) from public.questions q where q.topic_id = new.topic_id and q.id = any (new.wrong_ids) and q.id <> all (new.correct_ids)));
  end if;
  if new.task_id is not null then perform public.task_done(new.task_id, new.user_id, new.topic_id, null, new.score, new.total_questions); end if;
  return null;
end $$;
create trigger attempt_after after insert on public.quiz_attempts for each row execute function public.after_attempt();

-- ═════════════ 4. Jonli mock ═════════════
create table public.live_mocks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  blocks jsonb not null check (jsonb_typeof(blocks) = 'array' and jsonb_array_length(blocks) between 1 and 45),   -- boshlanguncha o‘quvchiga ko‘rinmaydi
  group_id uuid references public.study_groups (id) on delete cascade,  -- null: hamma qatnashadi
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  finalized_at timestamptz,
  counted boolean not null default false,                               -- natijalar tarixga va daftarga yozilgan
  items jsonb,                                                          -- har savolning qiyinligi (b, logit) va to‘g‘ri javoblar soni
  stats jsonb,
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at and ends_at <= starts_at + interval '6 hours')
);
create index live_time on public.live_mocks (ends_at desc);
create index live_group on public.live_mocks (group_id);
create table public.live_entries (
  live_id uuid not null references public.live_mocks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  answers jsonb not null default '{}',
  saved_at timestamptz,
  submitted_at timestamptz,
  correct integer,
  total integer,
  theta double precision,                                               -- Rash modelidagi qobiliyat, logit
  score numeric(4, 1),                                                  -- T = 50 + 10·(θ − μ)/σ, 0..75
  rank integer,
  primary key (live_id, user_id)
);
create index live_entries_user on public.live_entries (user_id);

-- Jonli mock ketayotganda uning savollari boshqa yo‘l bilan tekshirilmaydi, aks holda kalit chiqib ketadi
create function public.live_locked(p_blocks jsonb) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.live_mocks l where l.finalized_at is null and now() between l.starts_at and l.ends_at + interval '75 seconds'
    and exists (select 1 from jsonb_array_elements(l.blocks) a join jsonb_array_elements(p_blocks) b on a.value = b.value))
$$;

drop function public.mock_submit(text, text, integer, boolean, jsonb, jsonb, integer, text);
create function public.mock_submit(p_kind text, p_title text, p_variant integer, p_timed boolean, p_blocks jsonb, p_answers jsonb, p_seconds integer, p_client text, p_task uuid default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare g jsonb; u uuid := auth.uid(); n integer;
begin
  if p_kind not in ('variant', 'mixed', 'topic') or jsonb_typeof(p_blocks) <> 'array' or jsonb_array_length(p_blocks) not between 1 and 45 or jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 40000 then
    raise exception 'noto‘g‘ri so‘rov' using errcode = '22023';
  end if;
  if not public.is_admin() then
    if exists (select 1 from jsonb_array_elements(p_blocks) e left join public.mock_variants v on v.id = (e ->> 0)::int where v.is_published is not true) then
      raise exception 'variant ochiq emas' using errcode = '42501';
    end if;
    if public.live_locked(p_blocks) then
      raise exception 'Bu savollarning bir qismi hozir jonli mockda. U tugagach yuboring.' using errcode = 'MS423';
    end if;
  end if;
  g := public.mock_grade(p_blocks, p_answers);
  if u is not null then
    insert into public.mock_attempts (user_id, kind, variant_id, title, timed, blocks, answers, correct, total, seconds, client_id)
    values (u, p_kind, case when p_kind = 'variant' then p_variant end, left(p_title, 120), p_timed, p_blocks, p_answers, (g ->> 'correct')::int, (g ->> 'total')::int, least(greatest(p_seconds, 0), 86400), left(p_client, 60))
    on conflict (user_id, client_id) do nothing;
    get diagnostics n = row_count;
    if n > 0 then
      perform public.mistakes_mock(u, g -> 'items', p_answers);
      -- vazifa faqat variantning hamma topshirig‘i bilan topshirilsa hisoblanadi
      if p_task is not null and p_kind = 'variant' and (select count(*) from public.mock_blocks where variant_id = p_variant)
          = (select count(distinct e) from jsonb_array_elements(p_blocks) e where (e ->> 0)::int = p_variant) then
        perform public.task_done(p_task, u, null, p_variant, (g ->> 'correct')::int, (g ->> 'total')::int);
      end if;
    end if;
    update public.profiles set last_active_at = now() where id = u;
  end if;
  return g;
end $$;

-- Topshiriqlar matni bilan: jonli mockdagi yashirin variant ham topshirgandan keyin tahlil qilinadi
create function public.mock_content(p_blocks jsonb) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(b) order by e.i), '[]') from jsonb_array_elements(p_blocks) with ordinality e(x, i)
  join public.mock_blocks b on b.variant_id = (e.x ->> 0)::int and b.slot = (e.x ->> 1)::int
$$;
create or replace function public.mock_review(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a public.mock_attempts;
begin
  select * into a from public.mock_attempts where id = p_id and (user_id = auth.uid() or public.is_admin());
  if a.id is null then return null; end if;
  if not public.is_admin() and public.live_locked(a.blocks) then
    raise exception 'Bu savollarning bir qismi hozir jonli mockda. Tahlil u tugagach ochiladi.' using errcode = 'MS423';
  end if;
  return jsonb_build_object('blocks', a.blocks, 'answers', a.answers, 'title', a.title, 'seconds', a.seconds, 'grade', public.mock_grade(a.blocks, a.answers), 'content', public.mock_content(a.blocks));
end $$;

-- ───────────── Daftar: takrorlash ─────────────
create function public.mistakes_due(p_limit integer default 20, p_early boolean default false) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.j order by x.due_on, x.r), '[]') from (
    select m.due_on, random() as r, jsonb_build_object('id', m.id, 'step', m.step, 'wrong', m.wrong, 'due', m.due_on, 'slug', m.topic_slug,
      'book', case when q.id is not null then jsonb_build_object('q', q.question_latex, 'o', q.options, 'fig', q.figure, 'level', q.difficulty, 'source', q.source) end,
      'mock', case when b.slot is not null then to_jsonb(b) end) as j
    from public.mistakes m left join public.questions q on q.id = m.question_id left join public.mock_blocks b on b.variant_id = m.variant_id and b.slot = m.slot
    where m.user_id = auth.uid() and m.learned_at is null and (p_early or m.due_on <= public.today())
      and (m.slot is null or not public.live_locked(jsonb_build_array(jsonb_build_array(m.variant_id, m.slot))))
    order by m.due_on, m.created_at limit least(greatest(p_limit, 1), 50)
  ) x
$$;
create function public.mistakes_info() returns jsonb language sql stable security definer set search_path = '' as $$
  with m as (select * from public.mistakes where user_id = auth.uid())
  select jsonb_build_object(
    'due', (select count(*) from m where learned_at is null and due_on <= public.today()),
    'active', (select count(*) from m where learned_at is null),
    'learned', (select count(*) from m where learned_at is not null),
    'next', (select coalesce(jsonb_agg(jsonb_build_object('on', d, 'n', n) order by d), '[]') from (select due_on as d, count(*) as n from m where learned_at is null and due_on > public.today() group by 1 order by 1 limit 7) t),
    'topics', (select coalesce(jsonb_agg(jsonb_build_object('slug', topic_slug, 'n', n) order by n desc, topic_slug), '[]') from (select topic_slug, count(*) as n from m where learned_at is null group by 1 order by 2 desc limit 12) t))
$$;
-- p_answer: kitob savoli uchun variant raqami (0..3), mock uchun {"variant:raqam": javob}
create function public.mistake_answer(p_id uuid, p_answer jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare m public.mistakes; q public.questions; g jsonb; ok boolean; res jsonb;
begin
  select * into m from public.mistakes where id = p_id and user_id = auth.uid() for update;
  if m.id is null then raise exception 'Bu savol daftaringizda yo‘q.' using errcode = 'MS404'; end if;
  if m.question_id is not null then
    select * into q from public.questions where id = m.question_id;
    ok := p_answer = to_jsonb(q.correct_index);
    res := jsonb_build_object('correct', q.correct_index, 'explanation', coalesce(q.explanation_latex, ''));
  else
    if jsonb_typeof(p_answer) <> 'object' or length(p_answer::text) > 4000 then raise exception 'noto‘g‘ri so‘rov' using errcode = '22023'; end if;
    if public.live_locked(jsonb_build_array(jsonb_build_array(m.variant_id, m.slot))) then raise exception 'Bu savol hozir jonli mockda. U tugagach takrorlang.' using errcode = 'MS423'; end if;
    g := public.mock_grade(jsonb_build_array(jsonb_build_array(m.variant_id, m.slot)), p_answer);
    ok := (g ->> 'correct')::int = (g ->> 'total')::int;
    res := jsonb_build_object('grade', g);
  end if;
  if not ok then
    update public.mistakes set step = 0, due_on = public.today() + 2, wrong = wrong + 1, learned_at = null where id = m.id returning * into m;
  elsif m.learned_at is null and m.due_on <= public.today() then   -- muddatidan oldin to‘g‘ri yechilsa, jadval o‘zgarmaydi
    update public.mistakes set step = step + 1, due_on = public.today() + case step when 0 then 5 else 14 end, learned_at = case when step >= 2 then now() end where id = m.id returning * into m;
  end if;
  return res || jsonb_build_object('ok', ok, 'due', m.due_on, 'learned', m.learned_at is not null);
end $$;

-- ───────────── Rash modeli ─────────────
-- P(to‘g‘ri) = 1 / (1 + e^(b − θ)). Kirish: p_tot[i] – i-savolni nechta kishi yechgan, p_raw[j] – j-kishining to‘g‘ri javoblari.
-- 1) Savol qiyinligi b: marginal maksimal o‘xshashlik (EM, θ ~ N(0, s²)). 2) Qobiliyat θ: Warm bahosi (hammasi to‘g‘ri yoki xato bo‘lsa ham chekli).
-- Bu yerga hamma yechgan yoki hech kim yecholmagan savollar kirmaydi: ular odamlarni ajratmaydi.
create function public.rash_fit(p_tot integer[], p_raw integer[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  k int := cardinality(p_tot); np int := cardinality(p_raw); nq constant int := 49;
  t double precision[]; w double precision[]; nqv double precision[]; lz double precision[];
  tv int[]; tc int[]; m int; bv double precision[];                      -- bir xil sonda yechilgan savollarning qiyinligi ham bir xil
  rv int[]; rc int[]; nr int;
  s2 double precision := 1; dmax double precision; p double precision; f double precision; h double precision; mx double precision; sm double precision; lp double precision[]; d double precision;
  lo double precision; hi double precision; x double precision; g double precision; inf double precision; j3 double precision; b double precision[]; th jsonb := '{}';
begin
  select array_agg(v order by v), array_agg(c order by v) into tv, tc from (select v, count(*)::int as c from unnest(p_tot) v group by v) a;
  select array_agg(v order by v), array_agg(c order by v) into rv, rc from (select v, count(*)::int as c from unnest(p_raw) v group by v) a;
  m := cardinality(tv); nr := cardinality(rv);
  t := array(select -7.2 + 0.3 * i from generate_series(0, nq - 1) i);
  bv := array(select ln((np - v)::double precision / v) from unnest(tv) with ordinality u(v, i) order by i);
  for it in 1..400 loop
    for q in 1..nq loop
      f := -t[q] * t[q] / (2 * s2);
      for i in 1..m loop f := f - tc[i] * ln(1 + exp(t[q] - bv[i])); end loop;
      lz[q] := f; nqv[q] := 0;
    end loop;
    for r in 1..nr loop
      mx := '-infinity'; sm := 0;
      for q in 1..nq loop lp[q] := lz[q] + rv[r] * t[q]; if lp[q] > mx then mx := lp[q]; end if; end loop;
      for q in 1..nq loop w[q] := case when lp[q] - mx < -40 then 0 else exp(lp[q] - mx) end; sm := sm + w[q]; end loop;
      for q in 1..nq loop nqv[q] := nqv[q] + rc[r] * w[q] / sm; end loop;
    end loop;
    dmax := 0;
    for i in 1..m loop
      f := -tv[i]; h := 0;
      for q in 1..nq loop p := 1 / (1 + exp(bv[i] - t[q])); f := f + nqv[q] * p; h := h + nqv[q] * p * (1 - p); end loop;
      d := greatest(-1, least(1, f / h)); bv[i] := bv[i] + d; if abs(d) > dmax then dmax := abs(d); end if;
    end loop;
    f := 0; for q in 1..nq loop f := f + nqv[q] * t[q] * t[q]; end loop;
    f := greatest(f / np, 0.01); if abs(f - s2) > dmax then dmax := abs(f - s2); end if; s2 := f;
    exit when dmax < 0.0005;
  end loop;
  -- har bir ehtimoliy ball uchun θ
  for r in 1..nr loop
    lo := -15; hi := 15;
    for it in 1..45 loop
      x := (lo + hi) / 2; g := rv[r]; inf := 0; j3 := 0;
      for i in 1..m loop p := 1 / (1 + exp(bv[i] - x)); g := g - tc[i] * p; inf := inf + tc[i] * p * (1 - p); j3 := j3 + tc[i] * p * (1 - p) * (1 - 2 * p); end loop;
      if g + j3 / (2 * inf) > 0 then lo := x; else hi := x; end if;
    end loop;
    th := th || jsonb_build_object(rv[r]::text, x);
  end loop;
  b := array(select bv[array_position(tv, v)] from unnest(p_tot) with ordinality u(v, i) order by i);
  return jsonb_build_object('b', to_jsonb(b), 'theta', th, 'sd', sqrt(s2));
end $$;

-- Yakuniy hisob: ish tekshiriladi, Rash bali va o‘rin chiqadi. Kalit tuzatilsa, keyingi so‘rovda qayta hisoblanadi.
create function public.live_finalize(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare l public.live_mocks; fit jsonb; ids text[]; tot int[]; raws int[]; n int; mu double precision; sd double precision;
begin
  select * into l from public.live_mocks where id = p_id for update;
  if l.id is null or l.finalized_at is not null or now() < l.ends_at then return; end if;
  if now() < l.ends_at + interval '75 seconds' and exists (select 1 from public.live_entries where live_id = p_id and submitted_at is null) then return; end if;

  create temp table if not exists live_g (user_id uuid, id text, ok boolean, void boolean) on commit drop;
  delete from pg_temp.live_g where true;
  insert into pg_temp.live_g select e.user_id, i.key, (i.value ->> 'ok')::boolean, (i.value ->> 'void')::boolean
    from public.live_entries e cross join lateral jsonb_each(public.mock_grade(l.blocks, e.answers) -> 'items') i where e.live_id = p_id and e.answers <> '{}';
  update public.live_entries e set correct = null, total = null, theta = null, score = null, rank = null where live_id = p_id;
  update public.live_entries e set correct = g.c, total = g.t from (select user_id, count(*) filter (where ok and not void) as c, count(*) filter (where not void) as t from pg_temp.live_g group by 1) g where e.live_id = p_id and e.user_id = g.user_id;
  select count(*) into n from public.live_entries where live_id = p_id and correct is not null;

  select array_agg(id order by id), array_agg(c order by id) into ids, tot from (select id, count(*) filter (where ok)::int as c from pg_temp.live_g where not void group by id) x where c > 0 and c < n;
  if n >= 5 and cardinality(ids) >= 2 then
    select array_agg(c order by user_id) into raws from (select user_id, count(*) filter (where ok)::int as c from pg_temp.live_g where id = any (ids) group by user_id) x;
    if (select count(distinct v) from unnest(raws) v) > 1 then
      fit := public.rash_fit(tot, raws);
      update public.live_entries e set theta = (fit -> 'theta' ->> x.c::text)::double precision
        from (select user_id, count(*) filter (where ok) as c from pg_temp.live_g where id = any (ids) group by user_id) x where e.live_id = p_id and e.user_id = x.user_id;
      select avg(theta), stddev_pop(theta) into mu, sd from public.live_entries where live_id = p_id and theta is not null;
      update public.live_entries set score = least(75, greatest(0, round((50 + 10 * (theta - mu) / sd)::numeric, 1))) where live_id = p_id and theta is not null;
    end if;
  end if;
  update public.live_entries e set rank = r.r from (select user_id, rank() over (order by correct desc) as r from public.live_entries where live_id = p_id and correct is not null) r where e.live_id = p_id and e.user_id = r.user_id;

  update public.live_mocks set finalized_at = now(), counted = true,
    stats = jsonb_build_object('n', n, 'mu', mu, 'sigma', sd, 'rash', fit is not null),
    items = (select jsonb_object_agg(x.id, jsonb_build_object('ok', x.c, 'b', case when fit is not null and x.id = any (ids) then round((fit -> 'b' ->> (array_position(ids, x.id) - 1))::numeric, 2) end))
             from (select id, count(*) filter (where ok) as c from pg_temp.live_g where not void group by id) x)
    where id = p_id;

  insert into public.mock_attempts (user_id, kind, title, timed, blocks, answers, correct, total, seconds, client_id, created_at)
    select e.user_id, 'live', l.title, true, l.blocks, e.answers, e.correct, e.total,
      least(86400, greatest(0, extract(epoch from coalesce(e.submitted_at, l.ends_at) - greatest(e.joined_at, l.starts_at))::int)), 'live:' || l.id, coalesce(e.submitted_at, l.ends_at)
    from public.live_entries e where e.live_id = p_id and e.correct is not null
    on conflict (user_id, client_id) do update set correct = excluded.correct, total = excluded.total;
  if not l.counted then
    perform public.mistakes_mock(e.user_id, public.mock_grade(l.blocks, e.answers) -> 'items', e.answers) from public.live_entries e where e.live_id = p_id and e.correct is not null;
  end if;
end $$;

create function public.live_seen(l public.live_mocks) returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() or l.group_id is null or exists (select 1 from public.group_members m where m.group_id = l.group_id and m.user_id = auth.uid())
$$;

-- Ro‘yxat: savollar va variant nomi berilmaydi. «now» bilan qurilma soati server soatiga moslanadi.
create function public.live_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('now', now(), 'rows', coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'starts', l.starts_at, 'ends', l.ends_at, 'group', g.name,
    'joined', (select count(*) from public.live_entries e where e.live_id = l.id), 'me', e.user_id is not null, 'submitted', e.submitted_at is not null, 'score', e.score, 'rank', e.rank) order by l.starts_at desc), '[]'))
  from (select * from public.live_mocks order by starts_at desc limit 60) l left join public.study_groups g on g.id = l.group_id left join public.live_entries e on e.live_id = l.id and e.user_id = auth.uid()
  where public.live_seen(l)
$$;
create function public.live_join(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare l public.live_mocks;
begin
  if auth.uid() is null then raise exception 'Avval hisobingizga kiring.' using errcode = 'MS401'; end if;
  select * into l from public.live_mocks where id = p_id;
  if l.id is null or not public.live_seen(l) then raise exception 'Jonli mock topilmadi.' using errcode = 'MS404'; end if;
  if now() >= l.ends_at then raise exception 'Bu jonli mock tugagan.' using errcode = 'MS410'; end if;
  insert into public.live_entries (live_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
end $$;
create function public.live_open(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.live_mocks; e public.live_entries;
begin
  select * into e from public.live_entries where live_id = p_id and user_id = auth.uid();
  if e.live_id is null then raise exception 'Avval jonli mockka yoziling.' using errcode = 'MS403'; end if;
  select * into l from public.live_mocks where id = p_id;
  if now() < l.starts_at then raise exception 'Jonli mock hali boshlanmagan.' using errcode = 'MS425'; end if;
  return jsonb_build_object('now', now(), 'starts', l.starts_at, 'ends', l.ends_at, 'title', l.title, 'blocks', l.blocks, 'content', public.mock_content(l.blocks), 'answers', e.answers, 'submitted', e.submitted_at is not null);
end $$;
create function public.live_save(p_id uuid, p_answers jsonb, p_done boolean default false) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare l public.live_mocks; e public.live_entries;
begin
  if jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 40000 then raise exception 'noto‘g‘ri so‘rov' using errcode = '22023'; end if;
  select * into l from public.live_mocks where id = p_id;
  select * into e from public.live_entries where live_id = p_id and user_id = auth.uid() for update;
  if e.live_id is null then raise exception 'Avval jonli mockka yoziling.' using errcode = 'MS403'; end if;
  if e.submitted_at is null and l.finalized_at is null and now() between l.starts_at and l.ends_at + interval '60 seconds' then
    update public.live_entries set answers = p_answers, saved_at = now(), submitted_at = case when p_done then now() end where live_id = p_id and user_id = auth.uid() returning * into e;
    if p_done then update public.profiles set last_active_at = now() where id = auth.uid(); end if;
  end if;
  return jsonb_build_object('now', now(), 'ends', l.ends_at, 'submitted', e.submitted_at is not null or now() > l.ends_at + interval '60 seconds');
end $$;
create function public.live_results(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare l public.live_mocks;
begin
  select * into l from public.live_mocks where id = p_id;
  if l.id is null or auth.uid() is null or not public.live_seen(l) then raise exception 'Jonli mock topilmadi.' using errcode = 'MS404'; end if;
  if l.finalized_at is null and now() >= l.ends_at then
    perform public.live_finalize(p_id);
    select * into l from public.live_mocks where id = p_id;
  end if;
  return jsonb_build_object('now', now(), 'title', l.title, 'starts', l.starts_at, 'ends', l.ends_at, 'ready', l.finalized_at is not null, 'stats', l.stats, 'items', l.items,
    'topics', case when l.finalized_at is not null then (select jsonb_object_agg(b.variant_id || ':' || b.slot, b.topic) from jsonb_array_elements(l.blocks) x join public.mock_blocks b on b.variant_id = (x ->> 0)::int and b.slot = (x ->> 1)::int) end,
    'attempt', (select id from public.mock_attempts where user_id = auth.uid() and client_id = 'live:' || l.id),
    'rows', case when l.finalized_at is not null or public.is_admin() then (
      select coalesce(jsonb_agg(jsonb_build_object('name', p.full_name, 'correct', e.correct, 'total', e.total, 'score', e.score, 'rank', e.rank, 'me', e.user_id = auth.uid(), 'done', e.submitted_at is not null,
        'filled', case when l.finalized_at is null then (select count(*) from jsonb_object_keys(e.answers)) end) order by e.rank nulls last, p.full_name), '[]')
      from public.live_entries e join public.profiles p on p.id = e.user_id where e.live_id = p_id) else '[]'::jsonb end);
end $$;

-- Kalit tuzatilganda shu savol qatnashgan jonli mocklar ham qayta hisoblanadi
create or replace function public.mock_set_key(p_variant integer, p_slot integer, p_key jsonb) returns integer language plpgsql volatile security definer set search_path = '' as $$
declare n integer; ref jsonb := jsonb_build_array(jsonb_build_array(p_variant, p_slot));
begin
  if not public.is_admin() then raise exception 'faqat admin' using errcode = '42501'; end if;
  update public.mock_keys set key = p_key where variant_id = p_variant and slot = p_slot;
  if not found then raise exception 'savol topilmadi' using errcode = 'P0002'; end if;
  update public.mock_attempts a set correct = (g.r ->> 'correct')::int, total = (g.r ->> 'total')::int
    from (select id, public.mock_grade(blocks, answers) as r from public.mock_attempts where blocks @> ref) g
    where g.id = a.id and a.correct <> (g.r ->> 'correct')::int;
  get diagnostics n = row_count;
  update public.live_mocks set finalized_at = null where blocks @> ref and finalized_at is not null;
  return n;
end $$;

-- Bosh sahifadagi kartalar uchun bitta so‘rov
create function public.study_home() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('now', now(),
    'due', (select count(*) from public.mistakes where user_id = auth.uid() and learned_at is null and due_on <= public.today()),
    'active', (select count(*) from public.mistakes where user_id = auth.uid() and learned_at is null),
    'mocks', (select count(*) from public.mock_attempts where user_id = auth.uid()),
    'groups', (select count(*) from public.group_members where user_id = auth.uid()),
    'tasks', (select count(*) from public.tasks t join public.group_members m on m.group_id = t.group_id and m.user_id = auth.uid()
      where t.due_at > now() and not exists (select 1 from public.task_results r where r.task_id = t.id and r.user_id = auth.uid())),
    'live', (select jsonb_build_object('title', l.title, 'starts', l.starts_at, 'ends', l.ends_at) from public.live_mocks l where l.ends_at > now() and public.live_seen(l) order by l.starts_at limit 1))
$$;

-- ═════════════ Huquqlar ═════════════
alter table public.mistakes enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.tasks enable row level security;
alter table public.task_results enable row level security;
alter table public.live_mocks enable row level security;
alter table public.live_entries enable row level security;
revoke all on public.mistakes, public.study_groups, public.group_members, public.tasks, public.task_results, public.live_mocks, public.live_entries from anon, authenticated;

create policy "daftar: o‘ziniki" on public.mistakes for select to authenticated using (user_id = (select auth.uid()));
grant select on public.mistakes to authenticated;

grant select on public.study_groups, public.group_members, public.tasks, public.task_results to authenticated;
grant insert (name), update (name), delete on public.study_groups to authenticated;
grant delete on public.group_members to authenticated;
grant insert, update, delete on public.tasks to authenticated;
create policy "a’zo: o‘ziniki yoki admin" on public.group_members for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "a’zo: chiqish yoki chiqarish" on public.group_members for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "guruh: a’zolari yoki admin" on public.study_groups for select to authenticated using ((select public.is_admin()) or id in (select group_id from public.group_members where user_id = (select auth.uid())));
create policy "guruh: admin qo‘shadi" on public.study_groups for insert to authenticated with check ((select public.is_admin()));
create policy "guruh: admin tahrirlaydi" on public.study_groups for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "guruh: admin o‘chiradi" on public.study_groups for delete to authenticated using ((select public.is_admin()));
create policy "vazifa: a’zolari yoki admin" on public.tasks for select to authenticated using ((select public.is_admin()) or group_id in (select group_id from public.group_members where user_id = (select auth.uid())));
create policy "vazifa: admin qo‘shadi" on public.tasks for insert to authenticated with check ((select public.is_admin()));
create policy "vazifa: admin tahrirlaydi" on public.tasks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "vazifa: admin o‘chiradi" on public.tasks for delete to authenticated using ((select public.is_admin()));
create policy "vazifa natijasi: o‘ziniki yoki admin" on public.task_results for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Jonli mock faqat funksiyalar orqali o‘qiladi; admin yaratadi, vaqtini o‘zgartiradi, o‘chiradi
grant select (id) on public.live_mocks to authenticated;
grant insert (title, blocks, group_id, starts_at, ends_at), update (title, starts_at, ends_at), delete on public.live_mocks to authenticated;
create policy "jonli: admin ko‘radi" on public.live_mocks for select to authenticated using ((select public.is_admin()));
create policy "jonli: admin qo‘shadi" on public.live_mocks for insert to authenticated with check ((select public.is_admin()));
create policy "jonli: admin tahrirlaydi" on public.live_mocks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "jonli: admin o‘chiradi" on public.live_mocks for delete to authenticated using ((select public.is_admin()));

revoke execute on function public.mock_default_slug(), public.mock_slot_of(text), public.weak_topics(), public.today(), public.mistakes_book(uuid, uuid[]), public.mistakes_mock(uuid, jsonb, jsonb), public.new_code(),
  public.task_done(uuid, uuid, uuid, integer, integer, integer), public.group_join(text), public.after_attempt(), public.live_locked(jsonb), public.mock_submit(text, text, integer, boolean, jsonb, jsonb, integer, text, uuid),
  public.mock_content(jsonb), public.mistakes_due(integer, boolean), public.mistakes_info(), public.mistake_answer(uuid, jsonb), public.rash_fit(integer[], integer[]), public.live_finalize(uuid), public.live_seen(public.live_mocks),
  public.live_list(), public.live_join(uuid), public.live_open(uuid), public.live_save(uuid, jsonb, boolean), public.live_results(uuid), public.study_home() from public, anon, authenticated;
grant execute on function public.mock_submit(text, text, integer, boolean, jsonb, jsonb, integer, text, uuid), public.live_list(), public.study_home() to anon, authenticated;
grant execute on function public.new_code(), public.weak_topics(), public.group_join(text), public.mistakes_due(integer, boolean), public.mistakes_info(), public.mistake_answer(uuid, jsonb),
  public.live_join(uuid), public.live_open(uuid), public.live_save(uuid, jsonb, boolean), public.live_results(uuid) to authenticated;

-- Shu paytgacha topshirilgan mocklardagi xatolar ham daftarga tushadi
select public.mistakes_mock(user_id, public.mock_grade(blocks, answers) -> 'items', answers) from public.mock_attempts;

-- Admin jonli mockni muddatidan oldin tugatadi (server vaqti bilan)
create function public.live_stop(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'faqat admin' using errcode = '42501'; end if;
  update public.live_mocks set ends_at = now() where id = p_id and now() between starts_at and ends_at;
end $$;
revoke execute on function public.live_stop(uuid) from public, anon, authenticated;
grant execute on function public.live_stop(uuid) to authenticated;

-- Vazifa o‘chirilgan bo‘lsa ham natija yo‘qolmasin
create function public.clean_attempt() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.task_id is not null and not exists (select 1 from public.tasks where id = new.task_id) then new.task_id := null; end if;
  if cardinality(new.wrong_ids) > 20 then new.wrong_ids := '{}'; end if;
  return new;
end $$;
create trigger attempt_clean before insert on public.quiz_attempts for each row execute function public.clean_attempt();
revoke execute on function public.clean_attempt() from public, anon, authenticated;
