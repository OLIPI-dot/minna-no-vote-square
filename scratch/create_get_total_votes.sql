-- 📊 サイト全体の総投票数を返す関数
-- 各アンケート(surveys)の total_votes をそのまま集計します（optionsとのJOINをなくして高速化＆タイムアウト防止）。
create index if not exists idx_surveys_positive_total_votes
  on public.surveys (total_votes)
  where total_votes > 0;

create or replace function public.get_total_votes()
returns bigint
language sql
stable
set search_path = public
as $$
  select coalesce(sum(total_votes), 0)::bigint
  from public.surveys
  where total_votes > 0;
$$;

-- ログインしていない人（anon）もバナーで見られるように実行を許可
grant execute on function public.get_total_votes() to anon, authenticated;
