-- Daily practice streak: one row per learner per Malaysian calendar day with the score of that day's 5-question set.
-- Learners can read only their own rows. Writes go through record_daily_practice(), which stamps the SERVER's
-- Malaysia date, so a changed device clock cannot fake a streak.
--
-- Additive. To roll back:
--   DROP FUNCTION public.record_daily_practice(integer);
--   DROP TABLE public.daily_practice;

CREATE TABLE IF NOT EXISTS public.daily_practice (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  practice_day date NOT NULL,
  score smallint NOT NULL CHECK (score BETWEEN 0 AND 5),
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, practice_day)
);

ALTER TABLE public.daily_practice ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_practice FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.daily_practice TO authenticated;

DROP POLICY IF EXISTS daily_practice_select_own ON public.daily_practice;
CREATE POLICY daily_practice_select_own ON public.daily_practice
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Records today's daily set. A second attempt on the same day keeps the better score. Returns the day recorded.
CREATE OR REPLACE FUNCTION public.record_daily_practice(p_score integer)
RETURNS date
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_day date := (now() AT TIME ZONE 'Asia/Kuala_Lumpur')::date;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to record daily practice' USING ERRCODE = '42501';
  END IF;
  IF p_score IS NULL OR p_score < 0 OR p_score > 5 THEN
    RAISE EXCEPTION 'Daily score must be between 0 and 5' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.daily_practice AS d (user_id, practice_day, score)
  VALUES (v_uid, v_day, p_score)
  ON CONFLICT (user_id, practice_day) DO UPDATE
    SET score = GREATEST(d.score, EXCLUDED.score), completed_at = now();
  RETURN v_day;
END;
$$;

REVOKE ALL ON FUNCTION public.record_daily_practice(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_daily_practice(integer) TO authenticated;
