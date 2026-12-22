-- ジャーナルに「事実ログ（睡眠・気分・体調）」と「今日は1行だけ（天気と1行）」を足す。無い日は null
alter table public.journal_entries
  add column facts jsonb,
  add column quick jsonb;
