-- MS Math, 5-bosqich: halol natija. Test serverda boshlanadi va tekshiriladi, XP qoidalari, vazifada birinchi natija, guruh reytingi, jonli mock himoyasi. 0006 dan keyin.

-- ═════════════ 1. Kitob savollarining javobi yopiq ═════════════
-- Jadvalni endi faqat admin o‘qiydi; o‘quvchi savolni quiz_start orqali, javobni esa belgilagandan keyin oladi
drop policy "savol: hammaga" on public.questions;
revoke select on public.questions from anon;
create policy "savol: faqat admin ko‘radi" on public.questions for select to authenticated using ((select public.is_admin()));

create function public.question_counts() returns table (topic_id uuid, easy bigint, medium bigint, hard bigint, total bigint) language sql stable security definer set search_path = '' as $$
  select topic_id, count(*) filter (where difficulty = 'Oson'), count(*) filter (where difficulty = 'O‘rta'), count(*) filter (where difficulty = 'Qiyin'), count(*) from public.questions group by topic_id
$$;
create or replace view public.topics_with_counts with (security_invoker = true) as
  select t.*, coalesce(c.easy, 0)::int as easy, coalesce(c.medium, 0)::int as medium, coalesce(c.hard, 0)::int as hard, coalesce(c.total, 0)::int as question_count
  from public.topics t left join public.question_counts() c on c.topic_id = t.id;

-- ═════════════ 2. Test sessiyasi ═════════════
create table public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,       -- null: mehmon; ro‘yxatdan o‘tsa hisobiga ko‘chadi
  topic_id uuid not null references public.topics (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  question_ids uuid[] not null,
  answers integer[] not null,                                           -- tanlangan variantning bazadagi raqami, null: javob berilmagan
  timed boolean not null,
  started_at timestamptz not null default now(),
  ends_at timestamptz,                                                  -- null: erkin rejim
  finished_at timestamptz
);
create index sessions_user on public.quiz_sessions (user_id, started_at desc);
create index sessions_old on public.quiz_sessions (started_at);
create index sessions_topic on public.quiz_sessions (topic_id);
create index sessions_task on public.quiz_sessions (task_id) where task_id is not null;
alter table public.quiz_sessions enable row level security;             -- faqat quyidagi funksiyalar orqali
revoke all on public.quiz_sessions from anon, authenticated;

alter table public.quiz_attempts add column timed boolean not null default true, add column xp_ids uuid[] not null default '{}';   -- XP bergan savollar: har biri bir marta
revoke insert on public.quiz_attempts from authenticated;               -- natijani faqat server yozadi
revoke insert (user_id, topic_id, total_questions, time_spent_sec, correct_ids, client_id, created_at, wrong_ids, task_id) on public.quiz_attempts from authenticated;
drop policy "natija: o‘zinikini qo‘shadi" on public.quiz_attempts;

create or replace function public.score_attempt() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(array_agg(q.id), '{}'), count(*) into new.correct_ids, new.score from public.questions q where q.topic_id = new.topic_id and q.id = any (new.correct_ids);
  -- XP faqat taymerli testda va har savol uchun bir marta
  perform 1 from public.profiles where id = new.user_id for update;     -- ikki test bir vaqtda tugasa ham XP ikki marta yozilmaydi
  select coalesce(array_agg(q.id), '{}'), coalesce(sum(case q.difficulty when 'Oson' then 5 when 'O‘rta' then 10 else 15 end), 0) into new.xp_ids, new.earned_xp
    from public.questions q where new.timed and q.id = any (new.correct_ids)
      and not exists (select 1 from public.quiz_attempts a where a.user_id = new.user_id and a.topic_id = new.topic_id and q.id = any (a.xp_ids));
  return new;
end $$;

create function public.quiz_start(p_topic uuid, p_count integer, p_difficulty text default null, p_timed boolean default true, p_solved uuid[] default '{}', p_task uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); k public.tasks; s public.quiz_sessions; ids uuid[]; n int; sec int;
begin
  if p_task is not null then
    select t.* into k from public.tasks t join public.group_members m on m.group_id = t.group_id and m.user_id = u where t.id = p_task and t.kind = 'quiz';
    if k.id is not null then p_topic := k.topic_id; p_count := k.count; p_difficulty := k.difficulty; p_timed := k.timed; end if;   -- vazifa shartini o‘quvchi o‘zgartira olmaydi
  end if;
  if p_difficulty is not null and p_difficulty not in ('Oson', 'O‘rta', 'Qiyin') or cardinality(p_solved) > 5000 then raise exception 'noto‘g‘ri so‘rov' using errcode = '22023'; end if;
  if not exists (select 1 from public.topics where id = p_topic and (is_published or public.is_admin())) then raise exception 'Bu mavzu topilmadi.' using errcode = 'MS404'; end if;
  if u is not null then
    if (select count(*) from public.quiz_sessions where user_id = u and started_at > now() - interval '1 day') >= 150 then raise exception 'Bugun juda ko‘p test boshladingiz. Ertaga davom eting.' using errcode = 'MS429'; end if;
    select coalesce(array_agg(distinct x), '{}') into p_solved from public.quiz_attempts a cross join lateral unnest(a.correct_ids) x where a.user_id = u and a.topic_id = p_topic;
  end if;
  delete from public.quiz_sessions where id in (select id from public.quiz_sessions where started_at < now() - interval '30 days' limit 200);
  select array_agg(q.id order by q.i) into ids from public.pick_questions(p_topic, p_count, p_difficulty, p_solved) with ordinality q(id, topic_id, difficulty, question_latex, options, correct_index, explanation_latex, figure, source, created_at, i);
  n := coalesce(cardinality(ids), 0);
  if n = 0 then raise exception 'Bu mavzuga hali savol qo‘shilmagan.' using errcode = 'MS404'; end if;
  sec := n * case p_difficulty when 'Oson' then 60 when 'Qiyin' then 120 else 90 end;
  insert into public.quiz_sessions (user_id, topic_id, task_id, question_ids, answers, timed, ends_at)
    values (u, p_topic, k.id, ids, array_fill(null::int, array[n]), p_timed, case when p_timed then now() + make_interval(secs => sec) end) returning * into s;
  return jsonb_build_object('id', s.id, 'now', now(), 'ends', s.ends_at, 'questions', (
    select jsonb_agg(jsonb_build_object('id', q.id, 'topic_id', q.topic_id, 'difficulty', q.difficulty, 'question_latex', q.question_latex, 'options', q.options, 'figure', q.figure, 'source', q.source,
      'done', exists (select 1 from public.quiz_attempts a where a.user_id = u and a.topic_id = p_topic and q.id = any (a.xp_ids))) order by array_position(ids, q.id))
    from public.questions q where q.id = any (ids)));
end $$;

-- Sessiya egasi: hisobga bog‘langan bo‘lsa faqat o‘sha o‘quvchi, mehmonniki bo‘lsa raqamini bilgan qurilma
create function public.quiz_session(p_id uuid) returns public.quiz_sessions language plpgsql volatile security definer set search_path = '' as $$
declare s public.quiz_sessions;
begin
  select * into s from public.quiz_sessions where id = p_id and (user_id is null or user_id = auth.uid()) for update;
  if s.id is null then raise exception 'Bu test topilmadi. Yangi test boshlang.' using errcode = 'MS404'; end if;
  if s.user_id is null and s.finished_at is null and auth.uid() is not null then   -- mehmon test o‘rtasida hisobiga kirdi
    update public.quiz_sessions set user_id = auth.uid() where id = s.id returning * into s;
  end if;
  return s;
end $$;

-- p_index 1 dan boshlanadi. Birinchi javob qoladi, qayta yuborilsa ham o‘zgarmaydi.
create function public.quiz_answer(p_id uuid, p_index integer, p_pick integer) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare s public.quiz_sessions := public.quiz_session(p_id); c int;
begin
  if p_index is null or p_pick is null or p_index not between 1 and cardinality(s.question_ids) or p_pick not between 0 and 3 then raise exception 'noto‘g‘ri so‘rov' using errcode = '22023'; end if;
  if s.answers[p_index] is null then
    if s.finished_at is not null or now() > s.ends_at + interval '15 seconds' then raise exception 'Vaqt tugagan. Natijani ko‘ring.' using errcode = 'MS410'; end if;
    s.answers[p_index] := p_pick;
    update public.quiz_sessions set answers = s.answers where id = s.id;
  end if;
  select correct_index into c from public.questions where id = s.question_ids[p_index];
  return jsonb_build_object('picked', s.answers[p_index], 'correct', c);
end $$;

-- Natijani yozadi: kirgan o‘quvchiga bir marta, mehmonga hech narsa
create function public.quiz_record(s public.quiz_sessions) returns void language sql volatile security definer set search_path = '' as $$
  insert into public.quiz_attempts (user_id, topic_id, task_id, total_questions, time_spent_sec, timed, client_id, created_at, correct_ids, wrong_ids)
  select s.user_id, s.topic_id, s.task_id, cardinality(s.question_ids), least(86400, greatest(1, extract(epoch from least(s.finished_at, coalesce(s.ends_at, s.finished_at)) - s.started_at)::int)), s.timed, s.id::text, s.finished_at,
    coalesce(array_agg(q.id) filter (where a.pick = q.correct_index), '{}'), coalesce(array_agg(q.id) filter (where a.pick <> q.correct_index), '{}')
  from unnest(s.question_ids, s.answers) a(id, pick) join public.questions q on q.id = a.id
  where s.user_id is not null having count(*) > 0
  on conflict (user_id, client_id) do nothing
$$;

create function public.quiz_finish(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare s public.quiz_sessions := public.quiz_session(p_id); a public.quiz_attempts; g int;
begin
  if s.finished_at is null then
    update public.quiz_sessions set finished_at = now() where id = s.id returning * into s;
    perform public.quiz_record(s);
  end if;
  select * into a from public.quiz_attempts where user_id = s.user_id and client_id = s.id::text;
  select coalesce(sum(case q.difficulty when 'Oson' then 5 when 'O‘rta' then 10 else 15 end) filter (where s.timed and x.pick = q.correct_index), 0) into g from unnest(s.question_ids, s.answers) x(id, pick) join public.questions q on q.id = x.id;
  return jsonb_build_object('at', s.finished_at, 'xp', coalesce(a.earned_xp, g), 'timed', s.timed,
    'seconds', greatest(1, extract(epoch from least(s.finished_at, coalesce(s.ends_at, s.finished_at)) - s.started_at)::int),
    'keys', (select jsonb_agg(jsonb_build_object('id', x.id, 'picked', x.pick, 'correct', q.correct_index, 'explanation', coalesce(q.explanation_latex, '')) order by x.i)
      from unnest(s.question_ids, s.answers) with ordinality x(id, pick, i) join public.questions q on q.id = x.id));
end $$;

-- Mehmon paytida tugatilgan testlar ro‘yxatdan o‘tgach hisobga ko‘chadi
create function public.quiz_claim(p_ids uuid[]) returns integer language plpgsql volatile security definer set search_path = '' as $$
declare s public.quiz_sessions; n int := 0;
begin
  if auth.uid() is null then raise exception 'Avval hisobingizga kiring.' using errcode = 'MS401'; end if;
  for s in update public.quiz_sessions set user_id = auth.uid() where id in (select id from public.quiz_sessions where id = any (p_ids[1:200]) and user_id is null and finished_at is not null order by finished_at for update) returning * loop
    perform public.quiz_record(s);
    n := n + 1;
  end loop;
  return n;
end $$;

-- ═════════════ 3. Vazifa: birinchi natija hisoblanadi ═════════════
alter table public.task_results add column best_score integer, add column best_total integer, add column seen boolean not null default false;   -- seen: variant vazifadan oldin ham yechilgan
create or replace function public.task_done(p_task uuid, p_user uuid, p_topic uuid, p_variant integer, p_score integer, p_total integer) returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.task_results (task_id, user_id, score, total, best_score, best_total, seen)
  select t.id, p_user, p_score, p_total, p_score, p_total,
    p_variant is not null and (select count(*) from public.mock_attempts a where a.user_id = p_user and a.variant_id = p_variant) > 1   -- shu ishning o‘zi ham yozilgan
  from public.tasks t join public.group_members m on m.group_id = t.group_id and m.user_id = p_user
  where t.id = p_task and (case t.kind
    when 'quiz' then t.topic_id = p_topic and p_total >= least(t.count, (select count(*) from public.questions q where q.topic_id = t.topic_id and (t.difficulty is null or q.difficulty = t.difficulty)))
    else t.variant_id = p_variant end)
  on conflict (task_id, user_id) do update set attempts = public.task_results.attempts + 1,
    best_score = case when excluded.score * coalesce(public.task_results.best_total, public.task_results.total) > coalesce(public.task_results.best_score, public.task_results.score) * excluded.total then excluded.score else coalesce(public.task_results.best_score, public.task_results.score) end,
    best_total = case when excluded.score * coalesce(public.task_results.best_total, public.task_results.total) > coalesce(public.task_results.best_score, public.task_results.score) * excluded.total then excluded.total else coalesce(public.task_results.best_total, public.task_results.total) end
$$;

-- ═════════════ 4. Guruh ichidagi reyting ═════════════
create function public.group_board(p_group uuid) returns table (id uuid, full_name text, total_xp integer, tests_completed integer, avg_accuracy numeric, rank bigint) language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.total_xp, p.tests_completed, p.avg_accuracy, row_number() over (order by p.total_xp desc, p.avg_accuracy desc, p.created_at)
  from public.group_members m join public.profiles p on p.id = m.user_id
  where m.group_id = p_group and p.role = 'student' and (public.is_admin() or exists (select 1 from public.group_members x where x.group_id = p_group and x.user_id = auth.uid()))
$$;

-- ═════════════ 5. Jonli mock ═════════════
alter table public.live_entries add column away_count integer not null default 0, add column away_sec integer not null default 0;

-- Savollar tartibi har o‘quvchida boshqa; test, moslashtirish va ochiq savollar o‘z qismida qoladi
create or replace function public.live_open(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.live_mocks; e public.live_entries; mine jsonb;
begin
  select * into e from public.live_entries where live_id = p_id and user_id = auth.uid();
  if e.live_id is null then raise exception 'Avval jonli mockka yoziling.' using errcode = 'MS403'; end if;
  select * into l from public.live_mocks where id = p_id;
  if now() < l.starts_at then raise exception 'Jonli mock hali boshlanmagan.' using errcode = 'MS425'; end if;
  select jsonb_agg(x order by array_position(array['mcq', 'match', 'open'], b.kind), md5(e.user_id::text || p_id::text || x::text)) into mine
    from jsonb_array_elements(l.blocks) x join public.mock_blocks b on b.variant_id = (x ->> 0)::int and b.slot = (x ->> 1)::int;
  return jsonb_build_object('now', now(), 'starts', l.starts_at, 'ends', l.ends_at, 'title', l.title, 'blocks', mine, 'content', public.mock_content(mine), 'answers', e.answers, 'submitted', e.submitted_at is not null);
end $$;

-- Sahifadan chiqish: 0 – chiqdi, musbat son – necha soniyadan keyin qaytdi
create function public.live_away(p_id uuid, p_seconds integer) returns void language sql volatile security definer set search_path = '' as $$
  update public.live_entries e set away_count = e.away_count + case when p_seconds = 0 then 1 else 0 end, away_sec = least(86400, e.away_sec + least(greatest(p_seconds, 0), 21600))
  from public.live_mocks l where l.id = p_id and e.live_id = p_id and e.user_id = auth.uid() and e.submitted_at is null and now() between l.starts_at and l.ends_at
$$;

-- Bir xil xatolar: ikki kishi xato qilgan savollarda ularning xato javobi nechta joyda aynan bir xil, tasodifda esa nechta kutiladi.
-- Kutilgan son: shu xato javobni qolgan qatnashchilar orasida tanlash ulushi (kam ma’lumotda 1/3 ga, ochiq savolda 1/10 ga tortiladi).
-- Chegara taqlid bilan tanlangan: 15–120 kishida ko‘chirmaganlarni deyarli belgilamaydi, javobining 70% ini ko‘chirganni 10 tadan 8 marta topadi.
create function public.live_pairs(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.live_mocks;
begin
  if not public.is_admin() then raise exception 'faqat admin' using errcode = '42501'; end if;
  select * into l from public.live_mocks where id = p_id;
  if l.finalized_at is null or (select count(*) from public.live_entries where live_id = p_id and correct is not null) > 300 then return '[]'; end if;
  return (
    with w as materialized (
      select e.user_id as u, a.key as id, coalesce(a.value ->> 'n', a.value #>> '{}') as v, jsonb_typeof(a.value) = 'object' as op
      from public.live_entries e cross join lateral jsonb_each(e.answers) a join lateral (select public.mock_grade(l.blocks, e.answers) -> 'items' as items offset 0) g on true
      where e.live_id = p_id and e.correct is not null and not (g.items -> a.key ->> 'ok')::boolean and not (g.items -> a.key ->> 'void')::boolean
    ), n as (select id, v, count(*) as c, sum(count(*)) over (partition by id) as t, bool_or(op) as op from w group by id, v),
    x as (
      select a.u as a, b.u as b, a.v = b.v as same, least(0.95, (n.c - 1 + case when n.op then 0.3 else 1 end)::float / (n.t - 1 + 3)) as p
      from w a join w b on b.id = a.id and b.u > a.u join n on n.id = a.id and n.v = a.v
    ), s as (select a, b, count(*) as m, count(*) filter (where same) as k, sum(p) as ex, sum(p * (1 - p)) as va from x group by a, b)
    select coalesce(jsonb_agg(jsonb_build_object('a', pa.full_name, 'b', pb.full_name, 'both', s.m, 'same', s.k, 'expected', round(s.ex::numeric, 1)) order by (s.k - s.ex) / sqrt(s.va) desc), '[]')
    from s join public.profiles pa on pa.id = s.a join public.profiles pb on pb.id = s.b where s.k >= 6 and s.k - s.ex >= (4 + 0.5 * greatest(0, ln((select count(distinct u) from w) / 30.0))) * sqrt(s.va));
end $$;

create or replace function public.live_results(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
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
      select coalesce(jsonb_agg(jsonb_build_object('name', p.full_name, 'correct', e.correct, 'total', e.total, 'score', e.score, 'parts', case when e.user_id = auth.uid() or public.is_admin() then e.parts end, 'rank', e.rank, 'me', e.user_id = auth.uid(), 'done', e.submitted_at is not null,
        'filled', case when l.finalized_at is null then (select count(*) from jsonb_object_keys(e.answers)) end,
        'away', case when public.is_admin() then jsonb_build_array(e.away_count, e.away_sec) end) order by e.rank nulls last, p.full_name), '[]')
      from public.live_entries e join public.profiles p on p.id = e.user_id where e.live_id = p_id) else '[]'::jsonb end);
end $$;

revoke execute on function public.pick_questions(uuid, integer, text, uuid[]), public.question_counts(), public.quiz_start(uuid, integer, text, boolean, uuid[], uuid), public.quiz_session(uuid), public.quiz_answer(uuid, integer, integer), public.quiz_record(public.quiz_sessions), public.quiz_finish(uuid), public.quiz_claim(uuid[]),
  public.group_board(uuid), public.live_away(uuid, integer), public.live_pairs(uuid) from public, anon, authenticated;
grant execute on function public.question_counts(), public.quiz_start(uuid, integer, text, boolean, uuid[], uuid), public.quiz_answer(uuid, integer, integer), public.quiz_finish(uuid) to anon, authenticated;
grant execute on function public.quiz_claim(uuid[]), public.group_board(uuid), public.live_away(uuid, integer), public.live_pairs(uuid) to authenticated;
