-- Fold the six-stage ladder into four costumes:
-- Novice (T0), Adept (T1), Champion (T2), Awakened (T3).
-- Retired characters and snapshots are immutable; only active characters are
-- recomputed under the new gates.

delete from public.stage_thresholds;

insert into public.stage_thresholds (
  stage, min_level, min_stat, stat_count, sort_order, min_total_stat, min_events
) values
  ('novice',   1,  null, 0, 1, null, 0),
  ('adept',    5,  null, 0, 2, 16,   0),
  ('champion', 9,  null, 0, 3, 31,   0),
  ('awakened', 10, null, 0, 4, 34,   12);

do $$
declare
  v_character_id uuid;
begin
  for v_character_id in
    select id from public.characters where status = 'active'
  loop
    perform private.recompute_character(v_character_id);
  end loop;
end;
$$;
