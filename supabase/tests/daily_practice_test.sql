-- Daily practice streak: owners record and read their own day; nobody else can read or write it; scores are bounded.
begin;
select plan(7);

insert into auth.users (id, email, aud, role)
values
  ('77777777-7777-4777-8777-777777777701', 'daily-alice@example.test', 'authenticated', 'authenticated'),
  ('77777777-7777-4777-8777-777777777702', 'daily-bob@example.test',   'authenticated', 'authenticated');

-- ─── Alice ───────────────────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims to '{"sub":"77777777-7777-4777-8777-777777777701","role":"authenticated"}';

select is(
  public.record_daily_practice(4),
  (now() at time zone 'Asia/Kuala_Lumpur')::date,
  'recording uses the server''s Malaysia date'
);
select lives_ok($$ select public.record_daily_practice(2) $$, 'a second attempt on the same day is accepted');
select results_eq(
  $$ select count(*)::int, max(score)::int from public.daily_practice $$,
  $$ values (1, 4) $$,
  'one row per day, keeping the better score'
);
select throws_ok($$ select public.record_daily_practice(9) $$, '22023', null, 'scores above 5 are rejected');
select throws_ok(
  $$ insert into public.daily_practice (user_id, practice_day, score)
     values ('77777777-7777-4777-8777-777777777701', current_date - 30, 5) $$,
  '42501', null,
  'learners cannot write rows directly (no back-dated streaks)'
);

-- ─── Bob ─────────────────────────────────────────────────────────────────────
set local request.jwt.claims to '{"sub":"77777777-7777-4777-8777-777777777702","role":"authenticated"}';
select is((select count(*) from public.daily_practice)::bigint, 0::bigint, 'Bob cannot read Alice''s daily practice');

-- ─── Anonymous ───────────────────────────────────────────────────────────────
reset role;
set local role anon;
select throws_ok($$ select public.record_daily_practice(3) $$, '42501', null, 'anonymous users cannot record daily practice');

select * from finish();
rollback;
