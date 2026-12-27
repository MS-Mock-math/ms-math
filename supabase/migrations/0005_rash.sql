-- Rash balini barqarorlashtirish. 0004 dan keyin.
-- 1) 0 ball olganlar qiyinlik, μ va σ hisobidan chiqadi. 2) σ ning pastki chegarasi 0,45. 3) Daraja uchun eng kam xom ball. 4) Algebra va geometriya ballari.
alter table public.live_entries add column parts jsonb;

-- Rasmiy tuzilishda 14 topshiriq (18 javob) geometriya: 24–30, 33–35, 41–44
create function public.mock_section(p_id text) returns text language sql immutable set search_path = '' as $$
  select case when s between 24 and 30 or s = 33 or s between 41 and 44 then 'g' else 'a' end from (select public.mock_slot_of(split_part(p_id, ':', 2)) as s) t
$$;

-- Warm bahosi: r ta to‘g‘ri javobga mos qobiliyat. 0 va hammasi to‘g‘ri bo‘lganda ham chekli.
create function public.rash_wle(b double precision[], r integer) returns double precision language plpgsql immutable set search_path = '' as $$
declare lo double precision := -15; hi double precision := 15; x double precision; g double precision; i1 double precision; j3 double precision; p double precision; v double precision;
begin
  for it in 1..45 loop
    x := (lo + hi) / 2; g := r; i1 := 0; j3 := 0;
    foreach v in array b loop p := 1 / (1 + exp(v - x)); g := g - p; i1 := i1 + p * (1 - p); j3 := j3 + p * (1 - p) * (1 - 2 * p); end loop;
    if g + j3 / (2 * i1) > 0 then lo := x; else hi := x; end if;
  end loop;
  return x;
end $$;

create or replace function public.live_finalize(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare l public.live_mocks; fit jsonb; ids text[]; tot int[]; raws int[]; n int; n1 int; mu double precision; sd double precision; b double precision[]; raw_min int;
begin
  select * into l from public.live_mocks where id = p_id for update;
  if l.id is null or l.finalized_at is not null or now() < l.ends_at then return; end if;
  if now() < l.ends_at + interval '75 seconds' and exists (select 1 from public.live_entries where live_id = p_id and submitted_at is null) then return; end if;

  create temp table if not exists live_g (user_id uuid, id text, ok boolean, void boolean) on commit drop;
  delete from pg_temp.live_g where true;
  insert into pg_temp.live_g select e.user_id, i.key, (i.value ->> 'ok')::boolean, (i.value ->> 'void')::boolean
    from public.live_entries e cross join lateral jsonb_each(public.mock_grade(l.blocks, e.answers) -> 'items') i where e.live_id = p_id and e.answers <> '{}';
  update public.live_entries e set correct = null, total = null, theta = null, score = null, rank = null, parts = null where live_id = p_id;
  update public.live_entries e set correct = g.c, total = g.t from (select user_id, count(*) filter (where ok and not void) as c, count(*) filter (where not void) as t from pg_temp.live_g group by 1) g where e.live_id = p_id and e.user_id = g.user_id;
  select count(*), count(*) filter (where correct > 0) into n, n1 from public.live_entries where live_id = p_id and correct is not null;
  -- eng kam xom ball: tavakkal topiladigan javoblar o‘rtachasi + 2 standart og‘ish (to‘liq variantda 14)
  select ceil(sum(p) + 2 * sqrt(sum(p * (1 - p))))::int into raw_min from (select case k.kind when 'mcq' then 0.25 when 'match' then 1.0 / 6 else 0 end as p
    from (select distinct id from pg_temp.live_g where not void) i join public.mock_blocks k on k.variant_id = split_part(i.id, ':', 1)::int and k.slot = public.mock_slot_of(split_part(i.id, ':', 2))) x;

  select array_agg(id order by id), array_agg(c order by id) into ids, tot from (
    select g.id, count(*) filter (where g.ok)::int as c from pg_temp.live_g g join public.live_entries e on e.live_id = p_id and e.user_id = g.user_id and e.correct > 0 where not g.void group by g.id) x where c > 0 and c < n1;
  -- 0 ball olganlar savol qiyinligi, μ va σ hisobiga kirmaydi
  if n1 >= 5 and cardinality(ids) >= 2 then
    select array_agg(c order by user_id) into raws from (select g.user_id, count(*) filter (where g.ok)::int as c from pg_temp.live_g g join public.live_entries e on e.live_id = p_id and e.user_id = g.user_id and e.correct > 0 where g.id = any (ids) group by g.user_id) x;
    if (select count(distinct v) from unnest(raws) v) > 1 then
      fit := public.rash_fit(tot, raws);
      b := array(select v::double precision from jsonb_array_elements_text(fit -> 'b') with ordinality u(v, i) order by i);
      update public.live_entries e set theta = public.rash_wle(b, x.c::int)
        from (select user_id, count(*) filter (where ok) as c from pg_temp.live_g where id = any (ids) group by user_id) x where e.live_id = p_id and e.user_id = x.user_id;
      select avg(theta), stddev_pop(theta) into mu, sd from public.live_entries where live_id = p_id and theta is not null and correct > 0;
      -- 55 savolda bitta o‘lchash xatosi 0,33 logit atrofida; σ shunga yaqinlashsa, farqlar tasodifiy bo‘ladi va ball sun’iy cho‘zilmasin
      sd := greatest(sd, 0.45);
      update public.live_entries set score = least(75, greatest(0, round((50 + 10 * (theta - mu) / sd)::numeric, 1))) where live_id = p_id and theta is not null;
      -- bo‘limlar ham shu shkalada: θ faqat o‘sha bo‘lim savollaridan
      update public.live_entries e set parts = (select jsonb_object_agg(p.s, jsonb_build_object('ok', p.c, 'n', p.n, 't', least(75, greatest(0, round((50 + 10 * (public.rash_wle(p.bs, p.r) - mu) / sd)::numeric, 1)))))
        from (select public.mock_section(i.id) as s, count(*) filter (where i.ok) as c, count(*) as n, (count(*) filter (where i.ok and i.id = any (ids)))::int as r,
            array_agg(b[array_position(ids, i.id)] order by i.id) filter (where i.id = any (ids)) as bs from pg_temp.live_g i where i.user_id = e.user_id and not i.void group by 1) p where p.bs is not null)
        where live_id = p_id and theta is not null;
    end if;
  end if;
  update public.live_entries e set rank = r.r from (select user_id, rank() over (order by correct desc) as r from public.live_entries where live_id = p_id and correct is not null) r where e.live_id = p_id and e.user_id = r.user_id;

  update public.live_mocks set finalized_at = now(), counted = true,
    stats = jsonb_build_object('n', n, 'n1', n1, 'min', raw_min, 'mu', mu, 'sigma', sd, 'rash', fit is not null),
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
        'filled', case when l.finalized_at is null then (select count(*) from jsonb_object_keys(e.answers)) end) order by e.rank nulls last, p.full_name), '[]')
      from public.live_entries e join public.profiles p on p.id = e.user_id where e.live_id = p_id) else '[]'::jsonb end);
end $$;

revoke execute on function public.mock_section(text), public.rash_wle(double precision[], integer) from public, anon, authenticated;
